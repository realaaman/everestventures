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
    features: ["Free AI visibility report", "Website preview"],
  },
  starter: {
    publish: true,
    customDomain: false,
    trackEveryDays: 7,
    syncEveryDays: 14,
    pagesPerMonth: 1,
    faqRefresh: false,
    indexNow: true,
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
    pagesPerMonth: 2,
    faqRefresh: false,
    indexNow: true,
    features: [
      "Website live on your own domain",
      "Weekly AI visibility tracking on every engine",
      "Competitor + source tracking",
      "Weekly review, rating & hours sync from Google",
      "2 new AI answer pages a month",
      "Schema, sitemap, llms.txt & instant indexing",
    ],
  },
  growth: {
    publish: true,
    customDomain: true,
    trackEveryDays: 3,
    syncEveryDays: 2,
    pagesPerMonth: 8,
    faqRefresh: true,
    indexNow: true,
    features: [
      "Everything in Pro",
      "AI visibility tracking every 3 days",
      "8 new AI answer pages a month",
      "FAQ re-tuned to what customers ask AI",
      "Review sync every 2 days",
    ],
  },
  agency: {
    publish: true,
    customDomain: true,
    trackEveryDays: 3,
    syncEveryDays: 2,
    pagesPerMonth: 15,
    faqRefresh: true,
    indexNow: true,
    features: [
      "Everything in Growth",
      "15 new AI answer pages a month",
      "Client-ready reports",
    ],
  },
};
