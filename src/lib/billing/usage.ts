import "server-only";
import { supabaseAdmin } from "@/lib/supabase/server";
import { LIVE_STATUSES } from "./org-plan";
import { getPricing } from "./pricing";
import { PLAN_ORDER, planRank, type AddonId, type PaidPlan } from "./plans";

// What an account may use this month, and what it has used: SEO articles,
// tracked AI prompts, authority credits and keyword searches. Rolling 30 days.

const DAY = 86_400_000;
const since = () => new Date(Date.now() - 30 * DAY).toISOString();

/** Free trials get a taste of each allowance, so the trial can't be used up as a free month. */
export const TRIAL_CAPS = { articles: 3, authority: 10, keywordSearches: 5 } as const;

export type Allowance = {
  tier: PaidPlan | "free";
  trial: boolean;
  articles: number;
  prompts: number;
  authority: number;
  businesses: number;
  keywordSearches: number;
  keywordRows: number;
  contentGap: boolean;
  whiteLabel: boolean;
  agencyDashboard: boolean;
  addons: Record<AddonId, number>;
};

const FREE: Omit<Allowance, "addons"> = { tier: "free", trial: false, articles: 0, prompts: 0, authority: 0, businesses: 1, keywordSearches: 0, keywordRows: 0, contentGap: false, whiteLabel: false, agencyDashboard: false };

export async function allowance(orgId: string): Promise<Allowance> {
  const db = supabaseAdmin();
  const [{ data: subs }, addonsRes, pricing] = await Promise.all([
    db.from("subscriptions").select("plan, status").eq("org_id", orgId).in("status", LIVE_STATUSES),
    db.from("plan_addons").select("addon, quantity").eq("org_id", orgId).in("status", ["active", "canceling"]),
    getPricing(),
  ]);
  const best = (subs ?? []).reduce<{ plan: string; status: string } | null>((b, s) => (!b || planRank(s.plan as string) > planRank(b.plan) ? (s as { plan: string; status: string }) : b), null);
  const extra: Record<AddonId, number> = { articles: 0, prompts: 0, authority: 0 };
  for (const a of addonsRes.error ? [] : (addonsRes.data ?? [])) {
    const def = pricing.addons.find((x) => x.id === a.addon);
    if (def) extra[def.id] += def.amount * (a.quantity as number);
  }
  if (!best || !planRank(best.plan)) return { ...FREE, addons: extra };
  const tier = PLAN_ORDER[planRank(best.plan) - 1];
  const p = pricing.plans[tier];
  const t = pricing.tools[tier];
  const trial = best.status === "trialing";
  const cap = (n: number, c: number) => (trial ? Math.min(n, c) : n);
  return {
    tier,
    trial,
    articles: cap(p.articles + extra.articles, TRIAL_CAPS.articles),
    prompts: p.prompts + extra.prompts,
    authority: cap(p.authority + extra.authority, TRIAL_CAPS.authority),
    businesses: p.businesses,
    keywordSearches: cap(t.keywordSearches, TRIAL_CAPS.keywordSearches),
    keywordRows: t.keywordRows,
    contentGap: t.contentGap,
    whiteLabel: t.whiteLabel,
    agencyDashboard: t.agencyDashboard,
    addons: extra,
  };
}

export type Usage = { articles: number; authority: number; keywordSearches: number; prompts: number };

export async function usage(orgId: string): Promise<Usage> {
  const db = supabaseAdmin();
  const from = since();
  const [pages, runs, locs] = await Promise.all([
    db.from("page_drafts").select("id", { count: "exact", head: true }).eq("org_id", orgId).gte("created_at", from),
    db.from("growth_runs").select("kind, authority_used").eq("org_id", orgId).gte("created_at", from),
    db.from("locations").select("id").eq("org_id", orgId),
  ]);
  const r = runs.error ? [] : (runs.data ?? []);
  return {
    articles: pages.count ?? 0,
    authority: r.reduce((s, x) => s + ((x.authority_used as number) ?? 0), 0),
    keywordSearches: r.filter((x) => x.kind === "keywords").length,
    prompts: await trackedPrompts((locs.data ?? []).map((l) => l.id as string)),
  };
}

/** Prompts tracked across the account: each business's latest tracked question set. */
async function trackedPrompts(locationIds: string[]) {
  if (!locationIds.length) return 0;
  const { data } = await supabaseAdmin().from("scans").select("location_id, report, created_at").in("location_id", locationIds).eq("status", "done").order("created_at", { ascending: false }).limit(locationIds.length * 3);
  const seen = new Set<string>();
  let n = 0;
  for (const s of data ?? []) {
    if (seen.has(s.location_id as string)) continue;
    seen.add(s.location_id as string);
    n += ((s.report as { prompts?: unknown[] } | null)?.prompts?.length ?? 0);
  }
  return n;
}

/** How many prompts each business may track, splitting the account's allowance. */
export async function promptsPerBusiness(orgId: string) {
  const a = await allowance(orgId);
  if (!a.prompts) return 0;
  const { count } = await supabaseAdmin().from("locations").select("id", { count: "exact", head: true }).eq("org_id", orgId).neq("plan", "free");
  return Math.max(1, Math.min(50, Math.floor(a.prompts / Math.max(1, count ?? 1))));
}

export class OverAllowance extends Error {}

/** Record a growth-tool run, refusing it if the month's allowance can't cover it. */
export async function recordRun(o: { orgId: string; locationId: string | null; kind: "keywords" | "content_gap" | "authority" | "outreach" | "gbp"; input: unknown; result: unknown; authority?: number }) {
  const { data, error } = await supabaseAdmin()
    .from("growth_runs")
    .insert({ org_id: o.orgId, location_id: o.locationId, kind: o.kind, input: o.input, result: o.result, authority_used: o.authority ?? 0 })
    .select("id")
    .single();
  if (error) throw new Error(/growth_runs/.test(error.message) ? "Run the growth tools SQL migration in Supabase first." : error.message);
  return data.id as string;
}

/** Throws OverAllowance with a plain message when this would go over. */
export async function checkAllowance(orgId: string, need: { authority?: number; keywordSearch?: boolean; contentGap?: boolean }) {
  const [a, u] = await Promise.all([allowance(orgId), usage(orgId)]);
  if (a.tier === "free") throw new OverAllowance("This comes with a paid plan. Start a free trial to use it.");
  if (need.contentGap && !a.contentGap) throw new OverAllowance("Content gap analysis comes with Pro and Growth.");
  if (need.keywordSearch && u.keywordSearches >= a.keywordSearches) throw new OverAllowance(`You've used this month's ${a.keywordSearches} keyword searches${a.trial ? " for the free trial" : ""}.`);
  if (need.authority && u.authority + need.authority > a.authority)
    throw new OverAllowance(`This needs ${need.authority} authority credit${need.authority === 1 ? "" : "s"} and you have ${Math.max(0, a.authority - u.authority)} left this month${a.trial ? " in your free trial" : ""}. Add 100 more from Billing.`);
  return { allowance: a, usage: u };
}
