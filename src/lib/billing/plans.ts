export type PaidPlan = "pro" | "growth";
export type Interval = "month" | "year";

// Pro covers one business, Growth up to five. Annual ≈ 2 months free (billed yearly).
export const PLANS: Record<PaidPlan, { name: string; month: number; year: number; blurb: string; features: string[] }> = {
  pro: {
    name: "Pro",
    month: 149,
    year: 124,
    blurb: "One business, fixed for you every month.",
    features: ["50 credits every month", "Review-built website on your own domain", "Weekly AI visibility tracking on every engine", "Competitor & source tracking", "SEO autopilot: 2 AI answer pages a month", "Weekly Google review & hours sync"],
  },
  growth: {
    name: "Growth",
    month: 499,
    year: 416,
    blurb: "Up to 5 businesses or locations.",
    features: ["Up to 5 businesses or locations", "150 credits every month", "Everything in Pro", "Tracking every 3 days", "SEO autopilot: 8 AI answer pages a month", "FAQ re-tuned to what customers ask AI", "No Visibloom badge · priority support"],
  },
};

/** What one charge costs: a month, or a full year up front. */
export const chargeFor = (plan: PaidPlan, interval: Interval) => (interval === "month" ? PLANS[plan].month : PLANS[plan].year * 12);

/* ------------------------------------------------------------- credits */

/** Free accounts get their first scan only; more scans need a plan or credits. */
export const STARTER_CREDITS = 0;
/** How many businesses (locations) each plan covers. */
export const PLAN_LOCATIONS = { free: 1, pro: 1, growth: 5 } as const;
/** Credits included with each plan per month (yearly plans get 12 months' worth up front). */
export const PLAN_CREDITS: Record<PaidPlan, number> = { pro: 50, growth: 150 };
export const CREDIT_COSTS = { scan: 10, rescan: 10, newBusiness: 20, content: 2, siteRewrite: 5, answerPage: 5 } as const;
export const CREDIT_PACKS = [
  { id: "p100", credits: 100, price: 29 },
  { id: "p300", credits: 300, price: 79, popular: true },
  { id: "p1000", credits: 1000, price: 199 },
] as const;
export type PackId = (typeof CREDIT_PACKS)[number]["id"];
