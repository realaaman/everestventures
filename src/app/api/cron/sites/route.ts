import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { queueConfigured } from "@/lib/scan/dispatch";
import { inngest } from "@/inngest/client";
import { sendWeeklyReports } from "@/lib/email/weekly";
import { automateSite, dueTracking, trackLocation } from "@/lib/sites/automation";

export const maxDuration = 300;

// Daily (vercel.json): scheduled AI-visibility tracking for paid locations, then
// the website SEO automation (Google sync, answer pages, FAQ, IndexNow).
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const started = Date.now();

  // Without the job queue, scans run inside this function: keep it to a few.
  const tracked: string[] = [];
  for (const l of await dueTracking(queueConfigured() ? 100 : 3)) {
    const id = await trackLocation(l.id, l.orgId).catch((e) => (console.error("tracking scan failed", e), null));
    if (id) tracked.push(id);
  }

  const { data: sites } = await supabaseAdmin()
    .from("sites")
    .select("id, automated_at, locations!inner(plan)")
    .eq("published", true)
    .in("locations.plan", ["starter", "pro", "growth", "agency"])
    .order("automated_at", { ascending: true, nullsFirst: true })
    .limit(queueConfigured() ? 1000 : 40);
  const automated: Record<string, string[]> = {};
  const due = (sites ?? []).filter((s) => !s.automated_at || Date.now() - new Date(s.automated_at).getTime() >= 20 * 3600_000);
  // With the job queue, every due site gets its own background run.
  if (queueConfigured() && due.length) {
    await inngest.send(due.map((s) => ({ name: "site/automate", data: { siteId: s.id }, id: `automate-${s.id}-${new Date().toISOString().slice(0, 10)}` })));
    for (const s of due) automated[s.id] = ["queued"];
  }
  for (const s of queueConfigured() ? [] : due) {
    if (Date.now() - started > 200_000) break;
    if (s.automated_at && Date.now() - new Date(s.automated_at).getTime() < 20 * 3600_000) continue;
    automated[s.id] = await automateSite(s.id).catch((e) => (console.error("automation failed", s.id, e), ["failed"]));
  }
  // Mondays: the weekly report email (score changes, the brief, website visits).
  const weekly = new Date().getUTCDay() === 1 ? await sendWeeklyReports().catch((e) => (console.error("weekly reports failed", e), { sent: 0 })) : null;
  return NextResponse.json({ tracked: tracked.length, automated, weekly });
}
