export type PaidPlan = "starter" | "pro" | "growth" | "agency";
export type Interval = "month" | "year";

/*
 * Pricing v2: three plans, sold by what they deliver (articles, tracked AI
 * prompts, authority credits), not by AI answer credits. These are the
 * defaults; the team can override prices, allowances and feature lists from
 * the admin dashboard (see ./pricing.ts), so read live values through
 * getPricing() on the server and pass them down.
 *
 * Agency is no longer sold; anyone already on it keeps Growth's allowances.
 */
export const PLAN_ORDER: PaidPlan[] = ["starter", "pro", "growth", "agency"];
/** The plans on sale. */
export const SALE_PLANS: PaidPlan[] = ["starter", "pro", "growth"];

export type Plan = {
  name: string;
  month: number;     // monthly price
  yearTotal: number; // yearly price, paid up front
  for: string;       // who it's for
  button: string;
  popular?: boolean;
  articles: number;  // SEO articles a month (whole account)
  prompts: number;   // AI prompts tracked every week (whole account)
  authority: number; // authority credits a month
  businesses: number;
  features: string[];
};

export const PLANS: Record<PaidPlan, Plan> = {
  starter: {
    name: "Starter",
    month: 49,
    yearTotal: 490,
    for: "Small businesses looking to improve their online visibility and attract more customers.",
    button: "Get Started",
    articles: 15,
    prompts: 25,
    authority: 25,
    businesses: 1,
    features: [
      "# Content",
      "15 SEO-optimized articles per month",
      "Automated article publishing",
      "Publish to WordPress, WooCommerce & Shopify",
      "AI-powered keyword research",
      "# AI visibility & authority",
      "25 tracked AI prompts",
      "Weekly AI visibility tracking",
      "AI brand mention tracking",
      "Competitor analysis",
      "25 monthly authority credits",
      "# Website & SEO",
      "Professional website builder",
      "Custom domain connectivity",
      "Technical SEO optimization",
      "# Reviews & Google profile",
      "Google Business Profile optimization",
      "Customer review management",
      "AI review response generator",
      "Google review link and QR code generator",
      "# Reports & support",
      "Basic business growth reports",
      "Email support",
    ],
  },
  pro: {
    name: "Pro",
    month: 99,
    yearTotal: 990,
    for: "Businesses looking to dominate their market and automate their online growth.",
    button: "Start Growing My Business",
    popular: true,
    articles: 40,
    prompts: 80,
    authority: 100,
    businesses: 1,
    features: [
      "# Content",
      "40 SEO-optimized articles per month",
      "Automated article publishing",
      "Publish to WordPress, WooCommerce & Shopify",
      "Advanced AI keyword research",
      "Content gap analysis",
      "# AI visibility & authority",
      "80 tracked AI prompts",
      "Weekly AI visibility tracking",
      "Historical visibility tracking",
      "AI brand mention tracking",
      "Advanced AI citation tracking",
      "Advanced competitor analysis",
      "100 monthly authority credits",
      "Backlink opportunity discovery",
      "# Website & SEO",
      "Professional website builder",
      "Custom domain connectivity",
      "Technical SEO optimization",
      "# Reviews & Google profile",
      "Google Business Profile optimization",
      "Advanced customer review management",
      "AI review response generator",
      "Google review link and QR code generator",
      "# Reports & support",
      "Monthly business growth reports",
      "Priority customer support",
    ],
  },
  growth: {
    name: "Growth",
    month: 249,
    yearTotal: 2490,
    for: "Established businesses, multiple brands, and marketing agencies looking to scale.",
    button: "Scale My Business",
    articles: 120,
    prompts: 300,
    authority: 350,
    businesses: 10,
    features: [
      "Everything included in Pro",
      "# Content",
      "120 SEO-optimized articles per month",
      "Publish to WordPress, WooCommerce & Shopify",
      "Advanced keyword and content research",
      "# AI visibility & authority",
      "300 tracked AI prompts",
      "Weekly AI visibility tracking",
      "Advanced AI citation intelligence",
      "Advanced competitor intelligence",
      "350 monthly authority credits",
      "Advanced backlink opportunity discovery",
      "# Multiple businesses",
      "Multiple business management",
      "Multiple website management",
      "Agency dashboard access",
      "# Reports & support",
      "White-label reports",
      "Custom report branding",
      "Advanced business growth analytics",
      "Monthly strategy consultation",
      "Priority customer support",
    ],
  },
  // Legacy, not sold: same allowances as Growth.
  agency: {
    name: "Agency",
    month: 249,
    yearTotal: 2490,
    for: "Legacy plan.",
    button: "Scale My Business",
    articles: 120,
    prompts: 300,
    authority: 350,
    businesses: 10,
    features: [],
  },
};

/** Feature lists use "# Heading" lines to start a group. */
export function featureGroups(features: string[]) {
  const groups: { title: string | null; items: string[] }[] = [];
  for (const f of features) {
    if (f.startsWith("#")) groups.push({ title: f.replace(/^#+\s*/, ""), items: [] });
    else if (f.trim()) {
      if (!groups.length) groups.push({ title: null, items: [] });
      groups[groups.length - 1].items.push(f);
    }
  }
  return groups.filter((g) => g.items.length);
}
export const featureItems = (features: string[]) => features.filter((f) => f.trim() && !f.startsWith("#"));

/** Monthly add-ons on top of any plan. */
export type AddonId = "articles" | "prompts" | "authority";
export type Addon = { id: AddonId; label: string; amount: number; price: number };
export const ADDONS: Addon[] = [
  { id: "articles", label: "additional SEO articles", amount: 30, price: 29 },
  { id: "prompts", label: "additional tracked AI prompts", amount: 80, price: 29 },
  { id: "authority", label: "additional authority credits", amount: 100, price: 29 },
];
export const isAddonId = (x: unknown): x is AddonId => x === "articles" || x === "prompts" || x === "authority";

/** What each plan can use in the growth tools (keyword searches and depth). */
export const TOOL_LIMITS: Record<PaidPlan, { keywordSearches: number; keywordRows: number; contentGap: boolean; whiteLabel: boolean; agencyDashboard: boolean }> = {
  starter: { keywordSearches: 20, keywordRows: 50, contentGap: false, whiteLabel: false, agencyDashboard: false },
  pro: { keywordSearches: 60, keywordRows: 200, contentGap: true, whiteLabel: false, agencyDashboard: false },
  growth: { keywordSearches: 200, keywordRows: 500, contentGap: true, whiteLabel: true, agencyDashboard: true },
  agency: { keywordSearches: 200, keywordRows: 500, contentGap: true, whiteLabel: true, agencyDashboard: true },
};

/** Authority credits each action uses. */
export const AUTHORITY_COSTS = { discovery: 5, research: 1, outreach: 1 } as const;

export const isPaidPlan = (p: unknown): p is PaidPlan => typeof p === "string" && (PLAN_ORDER as string[]).includes(p);
export const isSalePlan = (p: unknown): p is PaidPlan => typeof p === "string" && (SALE_PLANS as string[]).includes(p);
export const planRank = (p: string | null | undefined) => (isPaidPlan(p) ? PLAN_ORDER.indexOf(p) + 1 : 0);

/** What one charge costs: a month, or a full year up front. */
export const chargeFor = (plan: Pick<Plan, "month" | "yearTotal">, interval: Interval) => (interval === "month" ? plan.month : plan.yearTotal);
/** The yearly price per month, for display. */
export const perMonthYearly = (plan: Pick<Plan, "yearTotal">) => Math.round((plan.yearTotal / 12) * 100) / 100;

/* ------------------------------------------------------------- promotion */

/**
 * A real launch discount on monthly plans: percent off the first N monthly
 * charges, for checkouts started on or before endsAt (the end of that day,
 * US Pacific time). Checkout charges it, so the price shown is the price paid.
 * Editable from the admin dashboard.
 */
export type Promo = { on: boolean; percent: number; months: number; endsAt: string; label: string };
export const DEFAULT_PROMO: Promo = { on: true, percent: 60, months: 3, endsAt: "2026-12-31", label: "Launch offer" };
/** When the offer stops: the end of endsAt in US Pacific time (UTC-8 in winter). */
export const promoEndMs = (p: Pick<Promo, "endsAt">) => Date.parse(`${p.endsAt}T23:59:59-08:00`);
export const promoLive = (p: Promo, at: number) => p.on && p.percent > 0 && p.months > 0 && at <= promoEndMs(p);
/** The discounted monthly price, to the cent. */
export const promoPrice = (month: number, p: Pick<Promo, "percent">) => Math.round(month * (100 - p.percent)) / 100;

/* ------------------------------------------------------------- credits */

/** Free accounts get their first scan only; more scans need a plan or credits. */
export const STARTER_CREDITS = 0;
/** How many businesses each plan covers (paid plans: unlimited). */
export const PLAN_LOCATIONS = { free: 1, starter: PLANS.starter.businesses, pro: PLANS.pro.businesses, growth: PLANS.growth.businesses, agency: PLANS.agency.businesses } as const;
/** Internal AI usage pool per month (not shown to customers): covers tracking, re-checks and AI edits. Yearly plans get 12 months up front. */
export const PLAN_CREDITS: Record<PaidPlan, number> = { starter: 1_500, pro: 5_000, growth: 20_000, agency: 30_000 };

/** Free trial: card saved today, first charge after this many days, with that many days' worth of credits. */
export const TRIAL_DAYS = 7;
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
