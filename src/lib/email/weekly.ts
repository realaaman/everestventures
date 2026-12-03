import "server-only";
import { buildBrief } from "@/lib/brief";
import { siteUrl } from "@/lib/env";
import type { ScanReport } from "@/lib/scan/types";
import { supabaseAdmin } from "@/lib/supabase/server";
import { summarizeTraffic, type ViewRow } from "@/lib/traffic";
import { isEmailConfigured, sendEmail } from "./postmark";
import { weeklyEmail } from "./templates";

const PAID = ["starter", "pro", "growth", "agency"];

/** Monday's email to paying accounts: score changes, the brief, website visits. */
export async function sendWeeklyReports(limit = 50) {
  if (!isEmailConfigured()) return { sent: 0, skipped: "email not configured" };
  const db = supabaseAdmin();
  const { data: locs } = await db.from("locations").select("id, org_id, name, fixes(title, impact, status)").in("plan", PAID).limit(2000);
  const byOrg = new Map<string, { id: string; name: string; fixes: { title: string; impact: number | null; status: string }[] }[]>();
  for (const l of locs ?? []) byOrg.set(l.org_id, [...(byOrg.get(l.org_id) ?? []), l as never]);
  const { data: orgs } = await db.from("orgs").select("id, weekly_report_at").in("id", [...byOrg.keys()]);
  const today = new Date().toISOString().slice(0, 10);
  const since = new Date(Date.parse(today) - 14 * 86_400_000).toISOString().slice(0, 10);
  let sent = 0;
  for (const org of orgs ?? []) {
    if (sent >= limit) break;
    if (org.weekly_report_at && Date.now() - Date.parse(org.weekly_report_at) < 6 * 86_400_000) continue;
    const businesses = [];
    for (const l of (byOrg.get(org.id) ?? []).slice(0, 5)) {
      const { data: scans } = await db.from("scans").select("report, finished_at").eq("location_id", l.id).eq("status", "done").eq("is_sample", false).order("created_at", { ascending: false }).limit(2);
      const { data: rows } = await db.from("site_views").select("day, property, source, path, views").eq("location_id", l.id).gte("day", since);
      const traffic = summarizeTraffic((rows ?? []) as ViewRow[], today);
      const latest = (scans?.[0]?.report as ScanReport | null) ?? null;
      const prev = (scans?.[1]?.report as ScanReport | null) ?? null;
      const brief = latest ? buildBrief({ latest, prev, prevAt: scans?.[1]?.finished_at ?? null, fixes: l.fixes ?? [], traffic, siteActions: [] }) : null;
      businesses.push({
        name: l.name,
        score: latest?.score ?? null,
        delta: latest && prev ? latest.score - prev.score : null,
        visits: traffic.thisWeek.visits,
        ai: traffic.thisWeek.ai,
        items: (brief?.items ?? []).filter((i) => !/^Visibility |^Your starting point|website visit/.test(i.title)),
      });
    }
    if (!businesses.length) continue;
    const { data: owners } = await db.from("org_members").select("user_id").eq("org_id", org.id).eq("role", "owner");
    const site = siteUrl();
    const mail = weeklyEmail({ site, url: `${site}/dashboard`, businesses });
    for (const o of owners ?? []) {
      const { data: u } = await db.auth.admin.getUserById(o.user_id);
      if (!u?.user?.email) continue;
      const r = await sendEmail({ to: u.user.email, ...mail, tag: "weekly" });
      if (r.ok) sent++;
    }
    await db.from("orgs").update({ weekly_report_at: new Date().toISOString() }).eq("id", org.id);
  }
  return { sent };
}
