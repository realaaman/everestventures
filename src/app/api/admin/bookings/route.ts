import { NextResponse, type NextRequest } from "next/server";
import { currentAdmin } from "@/lib/admin";
import { addBlock, bookingById, bookingConfigured, calendar, cancelBooking, moveBooking, removeBlock, saveSettings, updateDetails } from "@/lib/booking/store";

// The team's booking calendar: list a range, edit calls, block time, settings.

const deny = () => NextResponse.json({ error: "Not allowed." }, { status: 403 });

export async function GET(req: NextRequest) {
  if (!(await currentAdmin())) return deny();
  if (!bookingConfigured()) return NextResponse.json({ error: "Supabase isn’t configured." }, { status: 503 });
  const from = Date.parse(req.nextUrl.searchParams.get("from") ?? "");
  const to = Date.parse(req.nextUrl.searchParams.get("to") ?? "");
  if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from || to - from > 62 * 86_400_000) return NextResponse.json({ error: "Bad range." }, { status: 400 });
  try {
    return NextResponse.json(await calendar(new Date(from).toISOString(), new Date(to).toISOString()), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    const msg = String(e instanceof Error ? e.message : e);
    return NextResponse.json({ error: /relation .* does not exist|booking_/.test(msg) ? "The booking tables aren’t set up yet. Run the bookings SQL migration in Supabase." : msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!(await currentAdmin())) return deny();
  const d = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const action = String(d.action ?? "");
  const out = (r: { error?: string } & Record<string, unknown>) => NextResponse.json(r, { status: r.error ? 400 : 200 });

  if (action === "settings") return out(await saveSettings((d.settings ?? {}) as Record<string, unknown>));
  if (action === "block") {
    const start = Number(d.start), end = Number(d.end);
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return out({ error: "Pick a start and an end." });
    return out(await addBlock(start, end, String(d.label ?? "").slice(0, 120)));
  }
  if (action === "unblock") return out(await removeBlock(String(d.id ?? "")));

  const b = await bookingById(String(d.id ?? ""));
  if (!b) return out({ error: "Booking not found." });
  if (action === "cancel") return out(await cancelBooking(b, "host"));
  if (action === "move") {
    const start = Number(d.start);
    const minutes = Number(d.minutes);
    if (!Number.isFinite(start)) return out({ error: "Pick a time." });
    return out(await moveBooking(b, start, "host", Number.isFinite(minutes) && minutes >= 10 && minutes <= 480 ? minutes : undefined));
  }
  if (action === "update") {
    const url = typeof d.meet_url === "string" ? d.meet_url.trim().slice(0, 500) : undefined;
    if (url && !/^https:\/\/\S+$/.test(url)) return out({ error: "The meeting link must start with https://" });
    const notes = typeof d.internal_notes === "string" ? d.internal_notes.slice(0, 4000) : undefined;
    return out(await updateDetails(b, { ...(url !== undefined ? { meet_url: url || null } : {}), ...(notes !== undefined ? { internal_notes: notes || null } : {}) }, Boolean(d.notify)));
  }
  return out({ error: "Unknown action." });
}
