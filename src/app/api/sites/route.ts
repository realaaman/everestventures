import type { NextRequest } from "next/server";
import { InsufficientCredits, spendCredits } from "@/lib/billing/credits";
import { CREDIT_COSTS } from "@/lib/billing/plans";
import { json, locationAccess } from "@/lib/sites/access";
import { buildSite, siteForLocation } from "@/lib/sites/store";

export const maxDuration = 180;

// Write a location's website from its reviews and scan (first time free; a full AI rewrite costs credits).
export async function POST(req: NextRequest) {
  const { locationId } = (await req.json().catch(() => ({}))) as { locationId?: string };
  const loc = await locationAccess(String(locationId ?? ""));
  if (!loc) return json({ error: "Business not found." }, 404);
  const existing = await siteForLocation(loc.id);
  if (existing) {
    try {
      await spendCredits(loc.orgId, CREDIT_COSTS.siteRewrite, "site_rewrite", `site_rewrite:${existing.id}:${Date.now()}`);
    } catch (e) {
      if (e instanceof InsufficientCredits) return json({ error: e.message, needCredits: true, buyUrl: "/dashboard?view=billing" }, 402);
      throw e;
    }
  }
  try {
    const site = await buildSite(loc.id, loc.orgId);
    return json({ site });
  } catch (e) {
    console.error("build site failed", e);
    return json({ error: e instanceof Error ? e.message : "We couldn't write the site. Please try again." }, 500);
  }
}
