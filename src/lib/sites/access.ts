import "server-only";
import { NextResponse } from "next/server";
import { supabaseAdmin, supabaseServer } from "@/lib/supabase/server";
import { siteById } from "./store";
import { SITE_TIERS, tierOf } from "./tiers";

export const json = (body: unknown, status = 200) => NextResponse.json(body, { status });

/** The signed-in member's view of a site: the row, its location's plan and tier. Null = no access. */
export async function siteAccess(siteId: string) {
  if (!/^[0-9a-f-]{36}$/.test(siteId)) return null;
  const sb = await supabaseServer();
  const { data: claims } = await sb.auth.getClaims();
  if (!claims?.claims?.sub) return null;
  // RLS: only members of the site's org can see it.
  const { data: visible } = await sb.from("sites").select("id").eq("id", siteId).maybeSingle();
  if (!visible) return null;
  const site = await siteById(siteId);
  if (!site) return null;
  const { data: loc } = await supabaseAdmin().from("locations").select("plan").eq("id", site.location_id).maybeSingle();
  const tier = tierOf(loc?.plan as string | undefined);
  return { site, tier, limits: SITE_TIERS[tier], userId: claims.claims.sub as string };
}

/** A location the signed-in user's org owns (RLS), with its org and plan. */
export async function locationAccess(locationId: string) {
  if (!/^[0-9a-f-]{36}$/.test(locationId)) return null;
  const sb = await supabaseServer();
  const { data } = await sb.from("locations").select("id, org_id, plan").eq("id", locationId).maybeSingle();
  if (!data?.org_id) return null;
  return { id: data.id as string, orgId: data.org_id as string, tier: tierOf(data.plan as string) };
}

export const upgradeNeeded = (what: string) =>
  json({ error: `${what} is part of the Pro and Growth plans.`, upgrade: true, buyUrl: "/dashboard?view=billing" }, 402);
