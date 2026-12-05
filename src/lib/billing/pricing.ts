import "server-only";
import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase/server";
import { ADDONS, DEFAULT_PROMO, PLANS, PLAN_ORDER, TOOL_LIMITS, type Addon, type PaidPlan, type Plan, type Promo } from "./plans";

// Live pricing: the defaults in plans.ts with the team's overrides from the
// admin dashboard on top. Everything that shows a price or checks an allowance
// reads this, so a change in the admin dashboard applies everywhere.

export type Pricing = { plans: Record<PaidPlan, Plan>; addons: Addon[]; tools: typeof TOOL_LIMITS; promo: Promo };
type Overrides = { promo?: Partial<Promo>; plans?: Partial<Record<PaidPlan, Partial<Plan>>>; addons?: Partial<Record<string, Partial<Addon>>>; tools?: Partial<Record<PaidPlan, Partial<(typeof TOOL_LIMITS)[PaidPlan]>>> };

const num = (v: unknown, lo: number, hi: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v * 100) / 100)) : undefined);
const txt = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);
const def = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>;

/** Keep only well-formed overrides, so a bad save can't break checkout. */
export function cleanOverrides(raw: unknown): Overrides {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, Record<string, Record<string, unknown>>>;
  const plans: Overrides["plans"] = {};
  for (const id of PLAN_ORDER) {
    const p = r.plans?.[id];
    if (!p) continue;
    plans[id] = def({
      name: txt(p.name, 30),
      month: num(p.month, 1, 100_000),
      yearTotal: num(p.yearTotal, 1, 1_000_000),
      for: txt(p.for, 200),
      button: txt(p.button, 40),
      articles: num(p.articles, 0, 10_000),
      prompts: num(p.prompts, 0, 10_000),
      authority: num(p.authority, 0, 100_000),
      businesses: num(p.businesses, 1, 10_000),
      features: Array.isArray(p.features) ? (p.features as unknown[]).map((f) => txt(f, 120)).filter((f): f is string => Boolean(f)).slice(0, 40) : undefined,
    });
  }
  const addons: Overrides["addons"] = {};
  for (const a of ADDONS) {
    const o = r.addons?.[a.id];
    if (o) addons[a.id] = def({ label: txt(o.label, 60), amount: num(o.amount, 1, 10_000), price: num(o.price, 1, 10_000) });
  }
  const tools: Overrides["tools"] = {};
  for (const id of PLAN_ORDER) {
    const t = r.tools?.[id];
    if (!t) continue;
    tools[id] = def({
      keywordSearches: num(t.keywordSearches, 0, 10_000),
      keywordRows: num(t.keywordRows, 10, 1_000),
      contentGap: typeof t.contentGap === "boolean" ? t.contentGap : undefined,
      whiteLabel: typeof t.whiteLabel === "boolean" ? t.whiteLabel : undefined,
      agencyDashboard: typeof t.agencyDashboard === "boolean" ? t.agencyDashboard : undefined,
    });
  }
  const pr = (raw && typeof raw === "object" ? (raw as Record<string, unknown>).promo : null) as Record<string, unknown> | null;
  const promo: Partial<Promo> | undefined = pr
    ? def({
        on: typeof pr.on === "boolean" ? pr.on : undefined,
        percent: num(pr.percent, 0, 90),
        months: num(pr.months, 1, 12),
        endsAt: typeof pr.endsAt === "string" && /^\d{4}-\d{2}-\d{2}$/.test(pr.endsAt) ? pr.endsAt : undefined,
        label: txt(pr.label, 40),
      })
    : undefined;
  return { plans, addons, tools, promo };
}

export function applyOverrides(o: Overrides): Pricing {
  const plans = Object.fromEntries(PLAN_ORDER.map((id) => [id, { ...PLANS[id], ...(o.plans?.[id] ?? {}) }])) as Record<PaidPlan, Plan>;
  const addons = ADDONS.map((a) => ({ ...a, ...(o.addons?.[a.id] ?? {}) }));
  const tools = Object.fromEntries(PLAN_ORDER.map((id) => [id, { ...TOOL_LIMITS[id], ...(o.tools?.[id] ?? {}) }])) as typeof TOOL_LIMITS;
  const promo = { ...DEFAULT_PROMO, ...(o.promo ?? {}) };
  promo.months = Math.round(promo.months);
  return { plans, addons, tools, promo };
}

export const DEFAULT_PRICING: Pricing = applyOverrides({});

async function readOverrides(): Promise<Overrides> {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return {};
  const { data, error } = await supabaseAdmin().from("pricing_settings").select("data").eq("id", 1).maybeSingle();
  if (error) return {}; // table not created yet: defaults
  return cleanOverrides(data?.data);
}

/** Live pricing, cached until the admin dashboard saves a change. */
export async function getPricing(): Promise<Pricing> {
  "use cache";
  cacheTag("pricing");
  cacheLife("hours");
  return applyOverrides(await readOverrides().catch(() => ({})));
}

export async function getOverrides() {
  return readOverrides();
}

export async function savePricing(raw: unknown, by: string) {
  const data = cleanOverrides(raw);
  const { error } = await supabaseAdmin().from("pricing_settings").upsert({ id: 1, data, updated_at: new Date().toISOString(), updated_by: by });
  if (error) return { error: /pricing_settings/.test(error.message) ? "Run the pricing SQL migration in Supabase first." : error.message };
  revalidateTag("pricing", { expire: 0 });
  return { ok: true as const };
}
