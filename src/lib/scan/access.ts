import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin, supabaseServer } from "@/lib/supabase/server";
import { clientIp } from "@/lib/request";
import { isAdminEmail } from "@/lib/admin";
import { creditBalance } from "@/lib/billing/credits";
import { PLAN_LOCATIONS, scanCredits } from "@/lib/billing/plans";
import { orgPlan, type OrgTier } from "@/lib/billing/org-plan";
import { planScan } from "./pipeline";
import { findOrgLocation, orgLocationCount, recentScanCount, requesterHash } from "./store";
import type { Business } from "./types";

const LIMIT_PER_DAY = { real: 3, sample: 25 };

export type Requester = {
  hash: string;
  userId?: string;
  orgId?: string;
  admin: boolean;
  balance: number | null;
  /** Signed in with an account: limited by plan and credits, not the daily cap. */
  paying: boolean;
  sample: boolean;
};

export async function requester(req: NextRequest): Promise<Requester> {
  const hash = requesterHash(clientIp(req));
  const sample = planScan({ name: "x", category: "x", city: "x", country: "US" }).sample;
  let userId: string | undefined;
  let orgId: string | undefined;
  const { data } = await (await supabaseServer()).auth.getClaims();
  const admin = isAdminEmail(data?.claims?.email as string | undefined); // the Visibloom team scans without limits
  if (data?.claims?.sub) {
    userId = data.claims.sub;
    const { data: m } = await supabaseAdmin().from("org_members").select("org_id").eq("user_id", userId).eq("role", "owner").limit(1).maybeSingle();
    orgId = m?.org_id;
  }
  const balance = orgId ? await creditBalance(orgId) : null;
  return { hash, userId, orgId, admin, balance, paying: admin || balance !== null, sample };
}

/** Anonymous visitors: a few free scans a day per network. */
export async function overDailyLimit(r: Requester) {
  if (r.paying) return null;
  const limit = r.sample ? LIMIT_PER_DAY.sample : LIMIT_PER_DAY.real;
  if ((await recentScanCount(r.hash)) < limit) return null;
  return NextResponse.json({ error: "You've reached today's free scan limit. Create an account or try again tomorrow." }, { status: 429 });
}

/**
 * Whether this account may scan this business, and where it goes. Paid plans
 * cover as many businesses as the plan allows (Growth: several) and use the
 * internal AI pool (see `scanCost`); a free account gets one scan of one business.
 */
export async function scanCharge(r: Requester, business: Business, placeId?: string): Promise<{ locationId?: string; tier: OrgTier; engines?: string[] } | { response: NextResponse }> {
  if (!r.orgId || !r.paying) return { tier: "free" };
  const locationId = await findOrgLocation(r.orgId, { placeId: business.placeId ?? placeId, name: business.name, city: business.city });
  const engines = locationId ? await locationEngines(locationId) : undefined;
  if (r.admin) return { locationId, tier: "agency", engines };
  const tier = await orgPlan(r.orgId);
  if (tier === "free" && (locationId || (await orgLocationCount(r.orgId)) >= PLAN_LOCATIONS.free)) {
    return {
      response: NextResponse.json(
        { error: "Free accounts include one scan. Start a 7-day free trial to keep tracking.", needCredits: true, upgrade: true, buyUrl: "/plans" },
        { status: 402 },
      ),
    };
  }
  if (!locationId) {
    const { allowance } = await import("@/lib/billing/usage");
    const a = await allowance(r.orgId);
    if ((await orgLocationCount(r.orgId)) >= a.businesses) {
      return {
        response: NextResponse.json(
          { error: `Your plan covers ${a.businesses} business${a.businesses === 1 ? "" : "es"}. Growth lets you manage several businesses from one account.`, upgrade: true, buyUrl: "/plans" },
          { status: 402 },
        ),
      };
    }
  }
  return { locationId, tier, engines };
}

/** Credits this scan uses: every question on every AI (free first scans and the team: none). */
export function scanCost(r: Requester, tier: OrgTier, questions: number, engines: number) {
  if (r.admin || !r.orgId || tier === "free") return 0;
  return scanCredits(questions, engines);
}

async function locationEngines(locationId: string) {
  const { data } = await supabaseAdmin().from("locations").select("engines").eq("id", locationId).maybeSingle();
  const e = data?.engines as string[] | null | undefined;
  return e?.length ? e : undefined;
}

export function noCredits(need: number, have: number) {
  return NextResponse.json(
    { error: "You’ve reached this month’s AI checks on your plan. Upgrade your plan to keep scanning.", needCredits: true, buyUrl: "/plans", need, have },
    { status: 402 },
  );
}

// Onboarding research costs real AI calls: a soft per-instance cap per network
// on top of the daily scan limit.
const hits = new Map<string, number[]>();
export function researchThrottled(r: Requester, perHour = 8) {
  if (r.paying) return false;
  const now = Date.now();
  const recent = (hits.get(r.hash) ?? []).filter((t) => now - t < 3_600_000);
  if (recent.length >= perHour) return true;
  recent.push(now);
  hits.set(r.hash, recent);
  if (hits.size > 5000) hits.clear();
  return false;
}
