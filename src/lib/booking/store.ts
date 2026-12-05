import "server-only";
import { randomBytes } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/server";
import { sendGuestEmail, sendHostEmail, type Booking } from "./emails";
import { DEFAULT_SETTINGS, cleanWeekly, openSlots, validZone, type Settings } from "./time";

// Database access for the booking calendar. Service role only: callers check
// who is asking (the guest's token, or currentAdmin()) before calling these.

export type Block = { id: string; starts_at: string; ends_at: string; label: string | null };

export const bookingConfigured = () => Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL);

const db = () => supabaseAdmin();

export async function getSettings(): Promise<Settings> {
  const { data, error } = await db().from("booking_settings").select("*").eq("id", 1).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return DEFAULT_SETTINGS;
  return {
    ...DEFAULT_SETTINGS,
    ...data,
    timezone: validZone(data.timezone) ? data.timezone : DEFAULT_SETTINGS.timezone,
    weekly: cleanWeekly(data.weekly),
  } as Settings;
}

export async function saveSettings(raw: Record<string, unknown>) {
  const num = (v: unknown, lo: number, hi: number, d: number) => {
    const n = Math.round(Number(v));
    return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
  };
  const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const tz = str(raw.timezone, 60);
  if (!validZone(tz)) return { error: "That time zone isn’t recognised." };
  const url = str(raw.meeting_url, 500);
  if (url && !/^https:\/\/\S+$/.test(url)) return { error: "The meeting link must start with https://" };
  const notify = str(raw.notify_email, 200);
  if (notify && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(notify)) return { error: "The notification email doesn’t look right." };
  const row = {
    id: 1,
    timezone: tz,
    slot_minutes: num(raw.slot_minutes, 10, 180, 30),
    buffer_minutes: num(raw.buffer_minutes, 0, 120, 0),
    min_notice_hours: num(raw.min_notice_hours, 0, 336, 12),
    days_ahead: num(raw.days_ahead, 1, 180, 30),
    weekly: cleanWeekly(raw.weekly),
    meeting_url: url || null,
    host_name: str(raw.host_name, 80) || DEFAULT_SETTINGS.host_name,
    notify_email: notify || null,
    title: str(raw.title, 120) || DEFAULT_SETTINGS.title,
    description: str(raw.description, 600) || DEFAULT_SETTINGS.description,
    updated_at: new Date().toISOString(),
  };
  const { error } = await db().from("booking_settings").upsert(row);
  return error ? { error: error.message } : { ok: true as const };
}

async function busy(fromIso: string, toIso: string, exceptId?: string) {
  const [b, k] = await Promise.all([
    db().from("bookings").select("id,starts_at,ends_at").eq("status", "confirmed").lt("starts_at", toIso).gt("ends_at", fromIso),
    db().from("booking_blocks").select("starts_at,ends_at").lt("starts_at", toIso).gt("ends_at", fromIso),
  ]);
  if (b.error) throw new Error(b.error.message);
  if (k.error) throw new Error(k.error.message);
  return [...(b.data ?? []).filter((x) => x.id !== exceptId), ...(k.data ?? [])].map((x) => ({ start: Date.parse(x.starts_at), end: Date.parse(x.ends_at) }));
}

export async function availableSlots(exceptId?: string) {
  const s = await getSettings();
  const now = Date.now();
  const until = new Date(now + (s.days_ahead + 2) * 86_400_000).toISOString();
  const slots = openSlots(s, await busy(new Date(now - 86_400_000).toISOString(), until, exceptId), now);
  return { settings: s, slots };
}

export type GuestInput = { name: string; email: string; website: string; phone: string; notes: string; tz: string; start: number };

export async function createBooking(g: GuestInput): Promise<{ booking: Booking } | { error: string; status: number }> {
  const { settings: s, slots } = await availableSlots();
  if (!slots.includes(g.start)) return { error: "That time was just taken or isn’t available. Please pick another.", status: 409 };
  const row = {
    token: randomBytes(24).toString("base64url"),
    name: g.name,
    email: g.email,
    website: g.website || null,
    phone: g.phone || null,
    notes: g.notes || null,
    guest_tz: validZone(g.tz) ? g.tz : null,
    starts_at: new Date(g.start).toISOString(),
    ends_at: new Date(g.start + s.slot_minutes * 60_000).toISOString(),
    meet_url: null,
  };
  const { data, error } = await db().from("bookings").insert(row).select("*").single();
  if (error) return error.code === "23505" ? { error: "That time was just taken. Please pick another.", status: 409 } : { error: "We couldn’t save your booking. Please try again.", status: 500 };
  const b = data as Booking;
  await Promise.allSettled([sendGuestEmail(b, s, "confirmed"), sendHostEmail(b, s, "new")]);
  return { booking: b };
}

export async function bookingByToken(token: string) {
  if (!/^[\w-]{20,64}$/.test(token)) return null;
  const { data } = await db().from("bookings").select("*").eq("token", token).maybeSingle();
  return (data as Booking | null) ?? null;
}

export async function cancelBooking(b: Booking, by: "guest" | "host") {
  const { data, error } = await db().from("bookings").update({ status: "cancelled", sequence: b.sequence + 1, updated_at: new Date().toISOString() }).eq("id", b.id).eq("status", "confirmed").select("*").maybeSingle();
  if (error) return { error: error.message };
  if (!data) return { error: "This call is already cancelled." };
  const s = await getSettings();
  const nb = data as Booking;
  await Promise.allSettled([sendGuestEmail(nb, s, "cancelled"), by === "guest" ? sendHostEmail(nb, s, "cancelled") : Promise.resolve()]);
  return { booking: nb };
}

/** Move a call. The guest can only pick open slots; the host can pick any time. */
export async function moveBooking(b: Booking, start: number, by: "guest" | "host", minutes?: number) {
  if (b.status !== "confirmed") return { error: "This call is cancelled." };
  const s = await getSettings();
  if (by === "guest") {
    const { slots } = await availableSlots(b.id);
    if (!slots.includes(start)) return { error: "That time isn’t available. Please pick another." };
  }
  const len = (minutes ?? (Date.parse(b.ends_at) - Date.parse(b.starts_at)) / 60_000) * 60_000;
  const { data, error } = await db()
    .from("bookings")
    .update({ starts_at: new Date(start).toISOString(), ends_at: new Date(start + len).toISOString(), sequence: b.sequence + 1, updated_at: new Date().toISOString() })
    .eq("id", b.id)
    .select("*")
    .single();
  if (error) return { error: error.code === "23505" ? "Another call already starts at that time." : error.message };
  const nb = data as Booking;
  await Promise.allSettled([sendGuestEmail(nb, s, "updated"), by === "guest" ? sendHostEmail(nb, s, "rescheduled") : Promise.resolve()]);
  return { booking: nb };
}

// ---- Admin calendar ----

export async function calendar(fromIso: string, toIso: string) {
  const [b, k, s] = await Promise.all([
    db().from("bookings").select("*").lt("starts_at", toIso).gt("ends_at", fromIso).order("starts_at"),
    db().from("booking_blocks").select("id,starts_at,ends_at,label").lt("starts_at", toIso).gt("ends_at", fromIso).order("starts_at"),
    getSettings(),
  ]);
  if (b.error) throw new Error(b.error.message);
  if (k.error) throw new Error(k.error.message);
  return { bookings: (b.data ?? []) as Booking[], blocks: (k.data ?? []) as Block[], settings: s };
}

export async function bookingById(id: string) {
  const { data } = await db().from("bookings").select("*").eq("id", id).maybeSingle();
  return (data as Booking | null) ?? null;
}

export async function updateDetails(b: Booking, patch: { meet_url?: string | null; internal_notes?: string | null }, notify: boolean) {
  const { data, error } = await db()
    .from("bookings")
    .update({ ...patch, ...(notify ? { sequence: b.sequence + 1 } : {}), updated_at: new Date().toISOString() })
    .eq("id", b.id)
    .select("*")
    .single();
  if (error) return { error: error.message };
  const nb = data as Booking;
  if (notify && nb.status === "confirmed") await sendGuestEmail(nb, await getSettings(), "updated").catch(() => null);
  return { booking: nb };
}

export async function addBlock(start: number, end: number, label: string) {
  const { data, error } = await db().from("booking_blocks").insert({ starts_at: new Date(start).toISOString(), ends_at: new Date(end).toISOString(), label: label || null }).select("id,starts_at,ends_at,label").single();
  return error ? { error: error.message } : { block: data as Block };
}

export async function removeBlock(id: string) {
  const { error } = await db().from("booking_blocks").delete().eq("id", id);
  return error ? { error: error.message } : { ok: true as const };
}
