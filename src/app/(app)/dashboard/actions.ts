"use server";

import { requireUser } from "@/lib/auth";
import { domainsConfigured, removeDomain } from "@/lib/sites/domains";
import { supabaseAdmin, supabaseServer } from "@/lib/supabase/server";

const STATUSES = ["todo", "in_progress", "done", "dismissed"] as const;
export type FixStatus = (typeof STATUSES)[number];

/** Move a fix along (to do → in progress → done). Row-level security limits it to the user's own org. */
export async function setFixStatus(fixId: string, status: FixStatus) {
  await requireUser();
  if (!/^[0-9a-f-]{36}$/i.test(fixId) || !STATUSES.includes(status)) return { ok: false };
  const supabase = await supabaseServer();
  const { error, count } = await supabase
    .from("fixes")
    .update({ status, done_at: status === "done" ? new Date().toISOString() : null }, { count: "exact" })
    .eq("id", fixId);
  return { ok: !error && (count ?? 0) > 0 };
}

/**
 * Remove a made-up demo business (created before Google was connected). Only
 * demo locations can go this way: real clients keep their history.
 */
export async function removeDemoClient(locationId: string) {
  await requireUser();
  if (!/^[0-9a-f-]{36}$/i.test(locationId)) return { ok: false };
  // Reading through row-level security proves the user belongs to its org.
  const { data } = await (await supabaseServer()).from("locations").select("id, google_place_id").eq("id", locationId).maybeSingle();
  if (!data || !String(data.google_place_id ?? "").startsWith("sample-")) return { ok: false };
  const { error } = await supabaseAdmin().from("locations").delete().eq("id", locationId);
  return { ok: !error };
}

/**
 * Delete a client for good: its scans, reports, tasks, website and traffic
 * go with it (the database cascades). Row-level security lets only the
 * account owner delete; a connected custom domain is released from Vercel.
 */
export async function deleteClient(locationId: string): Promise<{ ok: boolean; error?: string }> {
  await requireUser();
  if (!/^[0-9a-f-]{36}$/i.test(locationId)) return { ok: false, error: "Client not found." };
  const supabase = await supabaseServer();
  const { data: loc } = await supabase.from("locations").select("id").eq("id", locationId).maybeSingle();
  if (!loc) return { ok: false, error: "Client not found." };
  const { data: site } = await supabaseAdmin().from("sites").select("custom_domain").eq("location_id", locationId).maybeSingle();
  const { error, count } = await supabase.from("locations").delete({ count: "exact" }).eq("id", locationId);
  if (error) return { ok: false, error: "Couldn’t delete it. Please try again." };
  if (!count) return { ok: false, error: "Only the account owner can delete a client." };
  if (site?.custom_domain && domainsConfigured()) await removeDomain(site.custom_domain).catch(() => null);
  return { ok: true };
}

/**
 * Draft a reply to one of the business's Google reviews. Nothing is posted:
 * the owner copies it, edits it and posts it on Google themselves.
 */
export async function draftReviewReply(locationId: string, index: number) {
  await requireUser();
  if (!/^[0-9a-f-]{36}$/i.test(locationId) || !Number.isInteger(index) || index < 0 || index > 20) return { ok: false as const, error: "Unknown review." };
  const { aiConfigured } = await import("@/lib/sites/ai");
  if (!aiConfigured()) return { ok: false as const, error: "Reply drafting isn't switched on yet." };
  // Read through row-level security: only the user's own businesses.
  const { data } = await (await supabaseServer())
    .from("scans")
    .select("business")
    .eq("location_id", locationId)
    .eq("status", "done")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const business = data?.business as import("@/lib/scan/types").Business | null | undefined;
  const review = business?.reviews?.[index];
  if (!business || !review?.text?.trim()) return { ok: false as const, error: "That review has no text to reply to." };
  try {
    const { draftReply } = await import("@/lib/reviews/reply");
    return { ok: true as const, reply: await draftReply(business, review) };
  } catch (e) {
    console.error("review reply failed", e);
    return { ok: false as const, error: "We couldn't write a draft just now. Please try again." };
  }
}
