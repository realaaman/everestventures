import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";
import { TOOL_PAGES } from "@/lib/tools";

// Public pages of visibloom.ai. Businesses' sites have their own sitemaps (s/[site]/sitemap.xml).
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  return [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/scan`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${base}/free-ai-audit`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${base}/geo-rank-tracker`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${base}/geo-rank-tracker/sample`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/chatgpt-visibility-tracker`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${base}/perplexity-visibility-tracker`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${base}/gemini-visibility-tracker`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${base}/google-ai-overviews-tracker`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${base}/ai-competitor-analysis`, changeFrequency: "monthly", priority: 0.9 },
    // Utility tools (the trackers are listed above).
    ...TOOL_PAGES.filter((t) => t.kind === "utility").map((t) => ({ url: `${base}/${t.slug}`, changeFrequency: "monthly" as const, priority: 0.8 })),
    { url: `${base}/free-tools`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/report/sample`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/plans`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/privacy`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${base}/terms`, changeFrequency: "yearly", priority: 0.2 },
  ];
}
