import { isHex, isSectionId } from "./sections";
import type { SectionId, SiteContent } from "./types";

// What a client (or the AI, on their behalf) may change in a site's content.
// Facts synced from Google and the review quotes themselves are never rewritten.

const s = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : undefined);
const list = <T,>(v: unknown, max: number, map: (x: Record<string, unknown>) => T | null): T[] | undefined =>
  Array.isArray(v) ? (v.slice(0, max).map((x) => (x && typeof x === "object" ? map(x as Record<string, unknown>) : null)).filter(Boolean) as T[]) : undefined;

export function applyContentEdit(current: SiteContent, c: Record<string, unknown>): SiteContent {
  const next: SiteContent = { ...current };
  for (const k of ["tagline", "headline", "subheadline", "cta"] as const) {
    const v = s(c[k], k === "subheadline" ? 400 : 120);
    if (v) next[k] = v;
  }
  const about = Array.isArray(c.about) ? (c.about.map((p) => s(p, 1200)).filter(Boolean) as string[]) : undefined;
  if (about?.length) next.about = about.slice(0, 4);
  const services = list(c.services, 12, (x) => (s(x.name, 80) ? { name: s(x.name, 80)!, description: s(x.description, 300) ?? "" } : null));
  if (services) next.services = services;
  const highlights = list(c.highlights, 4, (x) => (s(x.title, 60) ? { title: s(x.title, 60)!, body: s(x.body, 300) ?? "" } : null));
  if (highlights) next.highlights = highlights;
  const faqs = list(c.faqs, 12, (x) => (s(x.q, 200) && s(x.a, 800) ? { q: s(x.q, 200)!, a: s(x.a, 800)! } : null));
  if (faqs) next.faqs = faqs;
  const areas = Array.isArray(c.areas) ? (c.areas.map((a) => s(a, 60)).filter(Boolean) as string[]).slice(0, 10) : undefined;
  if (areas) next.areas = areas;
  const seo = c.seo as Record<string, unknown> | undefined;
  if (seo && typeof seo === "object") next.seo = { title: s(seo.title, 70) || next.seo.title, description: s(seo.description, 170) || next.seo.description };
  if (typeof c.showPhotos === "boolean") next.showPhotos = c.showPhotos;

  // Reviews: keep only quotes that are already on the site (hide / reorder).
  if (Array.isArray(c.reviews)) {
    next.reviews = c.reviews.map((q) => current.reviews.find((r) => r.quote === (q as { quote?: string })?.quote)).filter(Boolean) as SiteContent["reviews"];
  }
  if (Array.isArray(c.pageOrder)) {
    const order = c.pageOrder as string[];
    next.pages = current.pages.filter((p) => order.includes(p.slug)).sort((a, b) => order.indexOf(a.slug) - order.indexOf(b.slug));
  }

  const layout = c.layout as Record<string, unknown> | undefined;
  if (layout && typeof layout === "object") {
    const ids = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter(isSectionId))] : undefined);
    const titles: Partial<Record<SectionId, string>> = {};
    if (layout.titles && typeof layout.titles === "object") {
      for (const [k, v] of Object.entries(layout.titles as Record<string, unknown>)) {
        const t = s(v, 90);
        if (isSectionId(k) && t) titles[k] = t;
      }
    }
    next.layout = {
      order: ids(layout.order) ?? current.layout?.order,
      hidden: ids(layout.hidden) ?? current.layout?.hidden,
      titles: layout.titles !== undefined ? titles : current.layout?.titles,
    };
  }
  const style = c.style as Record<string, unknown> | undefined;
  if (style && typeof style === "object") {
    next.style = { ...current.style, accent: isHex(style.accent) ? style.accent.toUpperCase() : undefined };
  }
  return next;
}
