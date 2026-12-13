// AI SEO audit for one product. Pure: the same checks run in the list and after a fix.

export type SeoInput = {
  title: string;
  seoTitle: string | null;
  seoDescription: string | null;
  descriptionText: string;
  images: { alt: string | null }[];
};

export type SeoIssue = { id: string; label: string; weight: number };

export function auditSeo(p: SeoInput): { score: number; issues: SeoIssue[] } {
  const issues: SeoIssue[] = [];
  const title = (p.seoTitle ?? "").trim();
  const desc = (p.seoDescription ?? "").trim();
  const words = p.descriptionText.trim().split(/\s+/).filter(Boolean).length;
  const noAlt = p.images.filter((i) => !(i.alt ?? "").trim()).length;

  if (!title) issues.push({ id: "seo-title-missing", label: "No search title: Google and AI use the product name only", weight: 20 });
  else if (title.length > 70) issues.push({ id: "seo-title-long", label: `Search title is ${title.length} characters (keep it under 70)`, weight: 8 });
  else if (title.length < 20) issues.push({ id: "seo-title-short", label: "Search title is very short", weight: 6 });

  if (!desc) issues.push({ id: "seo-desc-missing", label: "No meta description: search and AI show a random snippet", weight: 25 });
  else if (desc.length > 160) issues.push({ id: "seo-desc-long", label: `Meta description is ${desc.length} characters (keep it under 160)`, weight: 8 });
  else if (desc.length < 70) issues.push({ id: "seo-desc-short", label: "Meta description is too short to explain the product", weight: 10 });

  if (words < 50) issues.push({ id: "thin-description", label: `Product description has ${words} words: AI assistants need more to recommend it`, weight: 25 });
  if (!p.images.length) issues.push({ id: "no-images", label: "No product images", weight: 10 });
  else if (noAlt) issues.push({ id: "alt-missing", label: `${noAlt} of ${p.images.length} images have no alt text`, weight: 12 });

  const score = Math.max(0, 100 - issues.reduce((n, i) => n + i.weight, 0));
  return { score, issues };
}
