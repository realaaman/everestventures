import "server-only";
import { supabaseAdmin } from "@/lib/supabase/server";
import { PLAN_ORDER, planRank, type PaidPlan } from "./plans";

// One plan per account (org), covering every business in it. Each location's
// `plan` column mirrors the org's best live subscription, so per-business
// features (website, autopilot) can read it directly.

export const LIVE_STATUSES = ["trialing", "active", "canceling", "suspended"];
export type OrgTier = "free" | PaidPlan;

export async function orgPlan(orgId: string): Promise<OrgTier> {
  const { data } = await supabaseAdmin().from("subscriptions").select("plan").eq("org_id", orgId).in("status", LIVE_STATUSES);
  const best = Math.max(0, ...(data ?? []).map((s) => planRank(s.plan as string)));
  return best ? PLAN_ORDER[best - 1] : "free";
}

/** Recompute every location's plan from the org's live subscription. */
export async function applyOrgPlans(orgId: string) {
  const tier = await orgPlan(orgId);
  await supabaseAdmin().from("locations").update({ plan: tier }).eq("org_id", orgId).neq("plan", tier);
}
