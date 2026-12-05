export type PaidPlan = "starter" | "pro" | "growth" | "agency";
export type Interval = "month" | "year";

// One plan per account, unlimited businesses. Plans differ by how much AI coverage
// they include: a monthly pool of credits, where 1 credit = one answer from one AI
// (a question asked on one platform, once). Annual ≈ 2 months free.
export const PLAN_ORDER: PaidPlan[] = ["starter", "pro", "growth", "agency"];
/** The plans on sale: three. Agency is no longer sold but still works for anyone already on it. */
export const SALE_PLANS: PaidPlan[] = ["starter", "pro", "growth"];

export const PLANS: Record<PaidPlan, { name: string; month: number; year: number; credits: number; blurb: string; features: string[] }> = {
  starter: {
    name: "Starter",
    month: 49,
    year: 41,
    credits: 1_500,
    blurb: "See where you stand and track it weekly.",
    features: ["1,500 credits a month", "Unlimited businesses", "Every AI platform", "Review-built website (Visibloom address)", "1 AI answer page a month", "Competitor & source tracking"],
  },
  pro: {
    name: "Pro",
    month: 129,
    year: 108,
    credits: 5_000,
    blurb: "Track daily and get fixed for you.",
    features: ["5,000 credits a month", "Everything in Starter", "Website on your own domain", "20 SEO & AI answer pages a month", "Weekly Google review & hours sync"],
  },
  growth: {
    name: "Growth",
    month: 399,
    year: 333,
    credits: 20_000,
    blurb: "Several businesses, checked often.",
    features: ["20,000 credits a month", "Everything in Pro", "40 SEO & AI answer pages a month", "FAQ re-tuned to what customers ask AI", "No Visibloom badge · priority support"],
  },
  agency: {
    name: "Agency",
    month: 599,
    year: 499,
    credits: 30_000,
    blurb: "For agencies and multi-location brands.",
    features: ["30,000 credits a month", "Everything in Growth", "60 SEO & AI answer pages a month per business", "Client-ready reports", "Priority support"],
  },
};

export const isPaidPlan = (p: unknown): p is PaidPlan => typeof p === "string" && (PLAN_ORDER as string[]).includes(p);
export const isSalePlan = (p: unknown): p is PaidPlan => typeof p === "string" && (SALE_PLANS as string[]).includes(p);
export const planRank = (p: string | null | undefined) => (isPaidPlan(p) ? PLAN_ORDER.indexOf(p) + 1 : 0);

/** What one charge costs: a month, or a full year up front. */
export const chargeFor = (plan: PaidPlan, interval: Interval) => (interval === "month" ? PLANS[plan].month : PLANS[plan].year * 12);

/* ------------------------------------------------------------- credits */

/** Free accounts get their first scan only; more scans need a plan or credits. */
export const STARTER_CREDITS = 0;
/** How many businesses each plan covers (paid plans: unlimited). */
export const PLAN_LOCATIONS = { free: 1, starter: 10_000, pro: 10_000, growth: 10_000, agency: 10_000 } as const;
/** Credits included each month (yearly plans get 12 months' worth up front). */
export const PLAN_CREDITS: Record<PaidPlan, number> = { starter: 1_500, pro: 5_000, growth: 20_000, agency: 30_000 };

/** Free trial: card saved today, first charge after this many days, with that many days' worth of credits. */
export const TRIAL_DAYS = 3;
export const trialCredits = (plan: PaidPlan) => Math.round((PLAN_CREDITS[plan] * TRIAL_DAYS) / 30 / 10) * 10;
/** A small hold that proves the card works; released straight away. */
export const TRIAL_HOLD = 1;

/** Content work, priced in the same credits (an AI answer is the unit). */
export const CREDIT_COSTS = { content: 10, siteRewrite: 25, answerPage: 25, aiEdit: 3 } as const;
export const CREDIT_PACKS = [
  { id: "p2k", credits: 2_000, price: 29 },
  { id: "p6k", credits: 6_000, price: 79, popular: true },
  { id: "p20k", credits: 20_000, price: 199 },
] as const;
export type PackId = (typeof CREDIT_PACKS)[number]["id"];

/* ------------------------------------------------------------- coverage */

/** How often a business is re-checked, in days, and what that means per month. */
export const CADENCES = [
  { days: 30, label: "Monthly", perMonth: 1 },
  { days: 7, label: "Weekly", perMonth: 4 },
  { days: 3, label: "Every 3 days", perMonth: 10 },
  { days: 1, label: "Daily", perMonth: 30 },
] as const;
export type CadenceDays = (typeof CADENCES)[number]["days"];
export const DEFAULT_CADENCE: CadenceDays = 7;
export const checksPerMonth = (days: number) => CADENCES.find((c) => c.days === days)?.perMonth ?? 4;

/** Credits for one check: every question on every chosen AI. */
export const scanCredits = (questions: number, engines: number) => Math.max(1, questions) * Math.max(1, engines);

/** Credits a setup uses in a month. */
export const monthlyCredits = (o: { questions: number; engines: number; businesses: number; everyDays: number }) =>
  scanCredits(o.questions, o.engines) * Math.max(1, o.businesses) * checksPerMonth(o.everyDays);

/** The smallest plan on sale whose pool covers this need (the biggest if none does). */
export const planFor = (credits: number): PaidPlan => SALE_PLANS.find((p) => PLAN_CREDITS[p] >= credits) ?? SALE_PLANS[SALE_PLANS.length - 1];
