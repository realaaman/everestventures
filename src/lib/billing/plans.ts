export type PaidPlan = "pro" | "growth";
export type Interval = "month" | "year";

// Per location. Annual ≈ 2 months free (Pro $124/mo, Growth $249/mo, billed yearly).
export const PLANS: Record<PaidPlan, { name: string; month: number; year: number; blurb: string; features: string[] }> = {
  pro: {
    name: "Pro",
    month: 149,
    year: 124,
    blurb: "We fix it for you, every month.",
    features: ["Done-for-you fixes every month", "Monthly AI visibility re-scans", "AI-ready website on your own domain", "Competitor tracking"],
  },
  growth: {
    name: "Growth",
    month: 299,
    year: 249,
    blurb: "For businesses that want to lead their area.",
    features: ["Everything in Pro", "New AI-ready content pages monthly", "Review-reply drafting", "Priority support"],
  },
};

/** What one charge costs: a month, or a full year up front. */
export const chargeFor = (plan: PaidPlan, interval: Interval) => (interval === "month" ? PLANS[plan].month : PLANS[plan].year * 12);
