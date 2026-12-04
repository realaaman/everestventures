import "server-only";
import { siteUrl } from "@/lib/env";
import type { SiteRow } from "@/lib/sites/types";
import { supabaseAdmin } from "@/lib/supabase/server";
import { isEmailConfigured, sendEmail } from "./postmark";
import { goalEmail } from "./templates";

// Routine checks aren't news: only work that changed something goes in the email.
const ROUTINE = /^Checked Google|^Asked search engines/;

/** Pro and up: after a day's autopilot run, tell the owners what was finished. */
export async function sendGoalEmail(site: SiteRow, business: string, actions: string[]) {
  const done = actions.filter((a) => !ROUTINE.test(a));
  if (!done.length || !isEmailConfigured()) return { sent: 0 };
  const db = supabaseAdmin();
  const { data: owners } = await db.from("org_members").select("user_id").eq("org_id", site.org_id).eq("role", "owner");
  const root = siteUrl();
  const mail = goalEmail({ site: root, url: `${root}/dashboard?loc=${site.location_id}&view=website`, business, done });
  let sent = 0;
  for (const o of owners ?? []) {
    const { data: u } = await db.auth.admin.getUserById(o.user_id);
    if (!u?.user?.email) continue;
    const r = await sendEmail({ to: u.user.email, ...mail, tag: "goals" });
    if (r.ok) sent++;
  }
  return { sent };
}
