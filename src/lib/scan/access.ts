import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin, supabaseServer } from "@/lib/supabase/server";
import { clientIp } from "@/lib/request";
import { isAdminEmail } from "@/lib/admin";
import { creditBalance } from "@/lib/billing/credits";
import { CREDIT_COSTS, PLAN_LOCATIONS } from "@/lib/billing/plans";
import { orgPlan } from "@/lib/billing/org-plan";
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
 * What scanning this business costs this account: free for a new business
 * within the plan's limit, credits for a re-scan. Returns a 402 response when
 * the account can't scan it.
 */
export async function scanCharge(r: Requester, business: Business, placeId?: string): Promise<{ locationId?: string; cost: number; reason: string } | { response: NextResponse }> {
  if (!r.orgId || !r.paying) return { cost: 0, reason: "scan" };
  const locationId = await findOrgLocation(r.orgId, { placeId: business.placeId ?? placeId, name: business.name, city: business.city });
  if (r.admin) return { locationId, cost: 0, reason: "scan" };
  const tier = await orgPlan(r.orgId);
  let cost = 0;
  let reason = "scan";
  if (locationId) [cost, reason] = [CREDIT_COSTS.rescan, "rescan"];
  else if ((await orgLocationCount(r.orgId)) >= PLAN_LOCATIONS[tier]) {
    return {
      response: NextResponse.json(
        {
          error: tier === "growth"
            ? "Your Growth plan covers 5 businesses and all 5 are in use."
            : `Your ${tier === "pro" ? "Pro" : "free"} account covers one business. Upgrade to Growth to track up to 5.`,
          upgrade: true,
          needCredits: true,
          buyUrl: "/dashboard?view=billing",
        },
        { status: 402 },
      ),
    };
  }
  if (cost > (r.balance ?? 0)) {
    return {
      response: tier === "free"
        ? NextResponse.json({ error: "Free accounts include one scan. Upgrade to keep tracking, or add credits.", needCredits: true, upgrade: true, buyUrl: "/dashboard?view=billing" }, { status: 402 })
        : noCredits(cost, r.balance ?? 0),
    };
  }
  return { locationId, cost, reason };
}

export function noCredits(need: number, have: number) {
  return NextResponse.json(
    { error: `This scan needs ${need} credits and you have ${have}. Top up in Billing to keep scanning.`, needCredits: true, buyUrl: "/dashboard?view=billing" },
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
