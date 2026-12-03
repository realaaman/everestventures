import { json, siteAccess, upgradeNeeded } from "@/lib/sites/access";
import { automateSite } from "@/lib/sites/automation";
import { siteById } from "@/lib/sites/store";

export const maxDuration = 240;

// "Run now": the same automation the daily job does, at most once an hour.
export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const acc = await siteAccess((await params).id);
  if (!acc) return json({ error: "Site not found." }, 404);
  if (!acc.limits.publish) return upgradeNeeded("SEO automation");
  const last = acc.site.automated_at ? Date.now() - new Date(acc.site.automated_at).getTime() : Infinity;
  if (last < 3600_000) return json({ error: "Automation ran in the last hour. It runs again on its own every day." }, 429);
  const actions = await automateSite(acc.site.id, { force: true });
  return json({ actions, site: await siteById(acc.site.id) });
}
