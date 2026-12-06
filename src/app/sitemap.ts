import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";
import { TOOL_PAGES } from "@/lib/tools";
import { TOOLS_UPDATED } from "@/lib/tools/types";
import { BOTS } from "@/lib/tools/bots";
import { TERMS } from "@/lib/tools/glossary";
import { COMPARE_CHECKED, COMPETITORS } from "@/lib/compare";
import { INDUSTRIES, INDUSTRY_UPDATED } from "@/lib/industries";

// Public pages of visibloom.ai. Businesses' sites have their own sitemaps (s/[site]/sitemap.xml).
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  return [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/scan`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${base}/free-ai-audit`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${base}/book`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/geo-rank-tracker`, lastModified: TOOLS_UPDATED, changeFrequency: "monthly", priority: 0.9 },
    { url: `${base}/geo-rank-tracker/sample`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/chatgpt-visibility-tracker`, lastModified: TOOLS_UPDATED, changeFrequency: "monthly", priority: 0.9 },
    { url: `${base}/perplexity-visibility-tracker`, lastModified: TOOLS_UPDATED, changeFrequency: "monthly", priority: 0.9 },
    { url: `${base}/gemini-visibility-tracker`, lastModified: TOOLS_UPDATED, changeFrequency: "monthly", priority: 0.9 },
    { url: `${base}/google-ai-overviews-tracker`, lastModified: TOOLS_UPDATED, changeFrequency: "monthly", priority: 0.9 },
    { url: `${base}/ai-competitor-analysis`, lastModified: TOOLS_UPDATED, changeFrequency: "monthly", priority: 0.9 },
    { url: `${base}/is-my-business-on-chatgpt`, lastModified: TOOLS_UPDATED, changeFrequency: "monthly", priority: 0.9 },
    { url: `${base}/ai-overview-checker`, lastModified: TOOLS_UPDATED, changeFrequency: "monthly", priority: 0.9 },
    { url: `${base}/ai-hallucination-checker`, lastModified: TOOLS_UPDATED, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/ai-brand-sentiment-checker`, lastModified: TOOLS_UPDATED, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/ai-citation-source-finder`, lastModified: TOOLS_UPDATED, changeFrequency: "monthly", priority: 0.8 },
    // Utility tools (the trackers are listed above).
    ...TOOL_PAGES.filter((t) => t.kind === "utility").map((t) => ({ url: `${base}/${t.slug}`, lastModified: t.updated ?? TOOLS_UPDATED, changeFrequency: "monthly" as const, priority: 0.8 })),
    { url: `${base}/free-tools`, changeFrequency: "monthly", priority: 0.7 },
    // Reference directories.
    { url: `${base}/ai-bots`, lastModified: TOOLS_UPDATED, changeFrequency: "monthly", priority: 0.7 },
    ...BOTS.map((b) => ({ url: `${base}/ai-bots/${b.slug}`, lastModified: TOOLS_UPDATED, changeFrequency: "monthly" as const, priority: 0.6 })),
    { url: `${base}/geo-glossary`, lastModified: TOOLS_UPDATED, changeFrequency: "monthly", priority: 0.7 },
    ...TERMS.map((t) => ({ url: `${base}/geo-glossary/${t.slug}`, lastModified: TOOLS_UPDATED, changeFrequency: "monthly" as const, priority: 0.5 })),
    // Comparisons.
    { url: `${base}/compare`, lastModified: COMPARE_CHECKED, changeFrequency: "monthly", priority: 0.8 },
    ...COMPETITORS.map((c) => ({ url: `${base}/compare/${c.slug}`, lastModified: COMPARE_CHECKED, changeFrequency: "monthly" as const, priority: 0.8 })),
    { url: `${base}/for`, lastModified: INDUSTRY_UPDATED, changeFrequency: "monthly", priority: 0.8 },
    ...INDUSTRIES.map((i) => ({ url: `${base}/for/${i.slug}`, lastModified: INDUSTRY_UPDATED, changeFrequency: "monthly" as const, priority: 0.7 })),
    { url: `${base}/report/sample`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/plans`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/privacy`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${base}/terms`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${base}/refund-policy`, changeFrequency: "yearly", priority: 0.2 },
  ];
}
