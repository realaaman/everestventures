import "server-only";
import { supabaseAdmin } from "@/lib/supabase/server";
import { PLAN_LOCATIONS } from "./plans";

// A plan belongs to the account (org): Pro covers one business, Growth five.
// Each location's `plan` column mirrors what the org's live subscriptions cover.

const LIVE = ["active", "canceling", "suspended"];
export type OrgTier = "free" | "pro" | "growth";

async function liveSubs(orgId: string) {
  const { data } = await supabaseAdmin().from("subscriptions").select("plan, location_id, status").eq("org_id", orgId).in("status", LIVE);
  return (data ?? []) as { plan: string; location_id: string | null; status: string }[];
}

export async function orgPlan(orgId: string): Promise<OrgTier> {
  const subs = await liveSubs(orgId);
  return subs.some((s) => s.plan === "growth") ? "growth" : subs.some((s) => s.plan === "pro") ? "pro" : "free";
}

/** Recompute every location's plan from the org's live subscriptions. */
export async function applyOrgPlans(orgId: string) {
  const db = supabaseAdmin();
  const subs = await liveSubs(orgId);
  const { data: locs } = await db.from("locations").select("id, plan, created_at").eq("org_id", orgId).order("created_at", { ascending: true });
  if (!locs?.length) return;
  const want = new Map<string, OrgTier>(locs.map((l) => [l.id as string, "free"]));
  // Subscribed locations first, then oldest first.
  const subscribed = new Set(subs.map((s) => s.location_id).filter(Boolean) as string[]);
  const order = [...locs].sort((a, b) => Number(subscribed.has(b.id)) - Number(subscribed.has(a.id)));
  let growthSlots = subs.filter((s) => s.plan === "growth").length * PLAN_LOCATIONS.growth;
  for (const l of order) {
    if (growthSlots <= 0) break;
    want.set(l.id, "growth");
    growthSlots--;
  }
  const pros = subs.filter((s) => s.plan === "pro");
  for (const s of pros) {
    const target = s.location_id && want.get(s.location_id) === "free" ? s.location_id : order.find((l) => want.get(l.id) === "free")?.id;
    if (target) want.set(target, "pro");
  }
  for (const l of locs) {
    if (l.plan !== want.get(l.id)) await db.from("locations").update({ plan: want.get(l.id) }).eq("id", l.id);
  }
}
