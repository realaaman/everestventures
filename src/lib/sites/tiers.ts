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
    customDomain: false,
    trackEveryDays: 7,
    syncEveryDays: null, // Starter: the scan and fix list show what to fix; no Google refresh
    pagesPerMonth: 1,
    faqRefresh: false,
    indexNow: true,
    goalEmails: false,
    features: [
      "Website live on your Visibloom address",
      "AI visibility tracking on every engine",
      "Competitor + source tracking",
      "1 new AI answer page a month",
      "Schema, sitemap, llms.txt & instant indexing",
    ],
  },
  pro: {
    publish: true,
    customDomain: true,
    trackEveryDays: 7,
    syncEveryDays: 7,
    pagesPerMonth: 20,
    faqRefresh: false,
    indexNow: true,
    goalEmails: false, // off for now (owner decision, 2026-12-04)
    features: [
      "Website live on your own domain",
      "Weekly AI visibility tracking on every engine",
      "Competitor + source tracking",
      "Weekly review, rating & hours sync from Google",
      "20 new SEO & AI answer pages a month",
      "Schema, sitemap, llms.txt & instant indexing",
    ],
  },
  growth: {
    publish: true,
    customDomain: true,
    trackEveryDays: 3,
    syncEveryDays: 2,
    pagesPerMonth: 40,
    faqRefresh: true,
    indexNow: true,
    goalEmails: false, // off for now (owner decision, 2026-12-04)
    features: [
      "Everything in Pro",
      "AI visibility tracking every 3 days",
      "40 new SEO & AI answer pages a month",
      "FAQ re-tuned to what customers ask AI",
      "Review sync every 2 days",
    ],
  },
  agency: {
    publish: true,
    customDomain: true,
    trackEveryDays: 3,
    syncEveryDays: 2,
    pagesPerMonth: 60,
    faqRefresh: true,
    indexNow: true,
    goalEmails: false, // off for now (owner decision, 2026-12-04)
    features: [
      "Everything in Growth",
      "60 new SEO & AI answer pages a month",
      "Client-ready reports",
    ],
  },
};
