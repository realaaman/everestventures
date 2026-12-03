import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { siteUrl } from "@/lib/env";
import type { Business, ScanReport } from "@/lib/scan/types";
import { supabaseAdmin } from "@/lib/supabase/server";
import { isEmailConfigured, sendEmail } from "./postmark";
import { onboardingEmail, reportEmail } from "./templates";

const DAY = 86_400_000;

function secret() {
  return process.env.EMAIL_SIGNING_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "dev";
}
export function unsubscribeSig(leadId: string) {
  return createHmac("sha256", secret()).update(`unsub:${leadId}`).digest("hex").slice(0, 32);
}
export function verifyUnsubscribe(leadId: string, sig: string) {
  const want = Buffer.from(unsubscribeSig(leadId));
  const got = Buffer.from(sig);
  return want.length === got.length && timingSafeEqual(want, got);
}
export const unsubscribeUrl = (leadId: string) => `${siteUrl()}/unsubscribe?l=${leadId}&s=${unsubscribeSig(leadId)}`;

/**
 * Email the finished report to everyone who unlocked this scan and hasn't had it yet.
 * Safe to call any time: does nothing until the scan is done or if Postmark isn't set up.
 */
export async function sendReportToLeads(scanId: string) {
  if (!isEmailConfigured()) return;
  const db = supabaseAdmin();
  const { data: leads, error } = await db.from("leads").select("id, email").eq("scan_id", scanId).is("report_sent_at", null).limit(20);
  if (error || !leads?.length) return;
  const { data: s } = await db.from("scans").select("status, share_token, report, business").eq("id", scanId).maybeSingle();
  if (!s || s.status !== "done" || !s.report) return;
  const report = s.report as ScanReport;
  const b = s.business as Business;
  const mail = reportEmail({
    site: siteUrl(),
    url: `${siteUrl()}/scan/${s.share_token}`,
    business: b?.name ?? "your business",
    city: b?.city,
    score: report.score,
    named: report.namedCount,
    answered: report.answeredCount,
    competitors: report.competitors ?? [],
    fixes: report.fixes ?? [],
  });
  for (const l of leads) {
    // Claim first so two callers (unlock + scan finish) never double-send.
    const { data: claimed } = await db.from("leads").update({ report_sent_at: new Date().toISOString() }).eq("id", l.id).is("report_sent_at", null).select("id");
    if (!claimed?.length) continue;
    const r = await sendEmail({ to: l.email, ...mail, tag: "report" });
    if (!r.ok) await db.from("leads").update({ report_sent_at: null }).eq("id", l.id);
  }
}

/** Daily: the next onboarding email for leads who opted in. Returns how many were sent. */
export async function runOnboarding() {
  const address = process.env.EMAIL_POSTAL_ADDRESS;
  // Marketing email must carry a postal address (CAN-SPAM); don't send without one.
  if (!isEmailConfigured() || !address) return { sent: 0, skipped: "Postmark or EMAIL_POSTAL_ADDRESS not set" };
  const db = supabaseAdmin();
  const { data: leads } = await db
    .from("leads")
    .select("id, email, business_name, created_at, onboarding_step, scan_id, scans(share_token, score)")
    .eq("marketing_consent", true)
    .is("unsubscribed_at", null)
    .not("report_sent_at", "is", null)
    .lt("onboarding_step", 2)
    .order("created_at", { ascending: true })
    .limit(200);
  const seen = new Set<string>();
  let sent = 0;
  for (const l of leads ?? []) {
    const email = (l.email as string).toLowerCase();
    if (seen.has(email)) continue; // one email per person per day
    seen.add(email);
    const step = (l.onboarding_step as number) + 1;
    const dueAfter = step === 1 ? 2 * DAY : 5 * DAY;
    if (Date.now() - Date.parse(l.created_at as string) < dueAfter) continue;
    const scan = l.scans as unknown as { share_token: string; score: number | null } | null;
    const mail = onboardingEmail(step, {
      site: siteUrl(),
      url: scan ? `${siteUrl()}/scan/${scan.share_token}` : siteUrl(),
      business: (l.business_name as string) || "your business",
      score: scan?.score ?? null,
      unsubscribeUrl: unsubscribeUrl(l.id as string),
      address,
    });
    const r = await sendEmail({ to: email, ...mail, tag: `onboarding-${step}`, stream: "broadcast", unsubscribeUrl: unsubscribeUrl(l.id as string) });
    if (r.ok) {
      await db.from("leads").update({ onboarding_step: step, onboarding_last_at: new Date().toISOString() }).eq("id", l.id);
      sent++;
    }
  }
  return { sent };
}

/** Unsubscribe every lead row for this person's email. */
export async function unsubscribeLead(leadId: string) {
  const db = supabaseAdmin();
  const { data } = await db.from("leads").select("email").eq("id", leadId).maybeSingle();
  if (!data) return false;
  await db.from("leads").update({ unsubscribed_at: new Date().toISOString() }).eq("email", data.email as string).is("unsubscribed_at", null);
  return true;
}
