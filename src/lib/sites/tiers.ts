// What each plan gets from the website + SEO automation. One place to change it.

export type Tier = "free" | "starter" | "pro" | "growth" | "agency";

export const tierOf = (plan: string | null | undefined): Tier =>
  plan === "starter" || plan === "pro" || plan === "growth" || plan === "agency" ? plan : "free";

export const SITE_TIERS: Record<Tier, {
  publish: boolean;          // site live on the web
  customDomain: boolean;
  trackEveryDays: number | null; // scheduled AI-visibility re-scans (null = none)
  syncEveryDays: number | null;  // refresh reviews, rating, hours from Google
  pagesPerMonth: number;     // new AI answer pages written for prompts they're missing
  faqRefresh: boolean;       // re-tune the FAQ to what customers ask AI
  indexNow: boolean;         // ping search engines on every change
  goalEmails: boolean;       // a daily email listing what autopilot finished
  features: string[];
}> = {
  free: {
    publish: false,
    customDomain: false,
    trackEveryDays: null,
    syncEveryDays: null,
    pagesPerMonth: 0,
    faqRefresh: false,
    indexNow: false,
    goalEmails: false,
    features: ["Free AI visibility report", "Website preview"],
  },
  starter: {
    publish: true,
    customDomain: true,
    trackEveryDays: 7,
    syncEveryDays: 7,
    pagesPerMonth: 15, // articles are an account-wide allowance: see lib/billing/usage.ts
    faqRefresh: false,
    indexNow: true,
    goalEmails: false,
    features: [
      "Website live on your own domain",
      "Weekly AI visibility tracking",
      "Competitor + source tracking",
      "Weekly review, rating & hours sync from Google",
      "Automated SEO article publishing",
      "Schema, sitemap, llms.txt & instant indexing",
    ],
  },
  pro: {
    publish: true,
    customDomain: true,
    trackEveryDays: 7,
    syncEveryDays: 7,
    pagesPerMonth: 40,
    faqRefresh: true,
    indexNow: true,
    goalEmails: false, // off for now (owner decision, 2026-12-04)
    features: [
      "Website live on your own domain",
      "Weekly AI visibility tracking",
      "Competitor + source tracking",
      "Weekly review, rating & hours sync from Google",
      "Automated SEO article publishing",
      "FAQ re-tuned to what customers ask AI",
      "Schema, sitemap, llms.txt & instant indexing",
    ],
  },
  growth: {
    publish: true,
    customDomain: true,
    trackEveryDays: 7,
    syncEveryDays: 7,
    pagesPerMonth: 120,
    faqRefresh: true,
    indexNow: true,
    goalEmails: false, // off for now (owner decision, 2026-12-04)
    features: [
      "Everything in Pro",
      "Several businesses and websites",
      "White-label client reports",
    ],
  },
  agency: {
    publish: true,
    customDomain: true,
    trackEveryDays: 7,
    syncEveryDays: 7,
    pagesPerMonth: 120,
    faqRefresh: true,
    indexNow: true,
    goalEmails: false, // off for now (owner decision, 2026-12-04)
    features: [
      "Everything in Growth",
    ],
  },
};
