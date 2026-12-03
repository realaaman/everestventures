export type PaidPlan = "pro" | "growth";
export type Interval = "month" | "year";

// Per location. Annual ≈ 2 months free (Pro $124/mo, Growth $249/mo, billed yearly).
export const PLANS: Record<PaidPlan, { name: string; month: number; year: number; blurb: string; features: string[] }> = {
  pro: {
    name: "Pro",
    month: 149,
    year: 124,
    blurb: "We fix it for you, every month.",
    features: ["50 credits every month", "Done-for-you fixes every month", "Monthly AI visibility re-scans", "AI-ready website on your own domain", "Competitor tracking"],
  },
  growth: {
    name: "Growth",
    month: 299,
    year: 249,
    blurb: "For businesses that want to lead their area.",
    features: ["150 credits every month", "Everything in Pro", "New AI-ready content pages monthly", "Review-reply drafting", "Priority support"],
  },
};

/** What one charge costs: a month, or a full year up front. */
export const chargeFor = (plan: PaidPlan, interval: Interval) => (interval === "month" ? PLANS[plan].month : PLANS[plan].year * 12);

/* ------------------------------------------------------------- credits */

export const STARTER_CREDITS = 20;
/** Credits included with each plan per month (yearly plans get 12 months' worth up front). */
export const PLAN_CREDITS: Record<PaidPlan, number> = { pro: 50, growth: 150 };
export const CREDIT_COSTS = { scan: 10, rescan: 10, newBusiness: 20, content: 2 } as const;
export const CREDIT_PACKS = [
  { id: "p100", credits: 100, price: 29 },
  { id: "p300", credits: 300, price: 79, popular: true },
  { id: "p1000", credits: 1000, price: 199 },
] as const;
export type PackId = (typeof CREDIT_PACKS)[number]["id"];
