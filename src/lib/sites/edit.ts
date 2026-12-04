import { BLOCK_TYPES, FONTS, isBlockKey, isHex, isSectionId } from "./sections";
import { VARIANT_OPTIONS, type Variants } from "./presets";
import type { BlockKey, CustomBlock, SectionId, SectionLook, SiteContent } from "./types";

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
    const ids = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter(isBlockKey))].slice(0, 60) : undefined);
    const titles: Partial<Record<SectionId, string>> = {};
    if (layout.titles && typeof layout.titles === "object") {
      for (const [k, v] of Object.entries(layout.titles as Record<string, unknown>)) {
        const t = s(v, 90);
        if (isSectionId(k) && t) titles[k] = t;
      }
    }
    const looks: Partial<Record<BlockKey, SectionLook>> = {};
    if (layout.looks && typeof layout.looks === "object") {
      for (const [k, v] of Object.entries(layout.looks as Record<string, Record<string, unknown>>)) {
        if (!isBlockKey(k) || !v || typeof v !== "object") continue;
        const bg = ["default", "soft", "accent", "dark"].includes(v.bg as string) ? (v.bg as SectionLook["bg"]) : undefined;
        const space = ["compact", "normal", "roomy"].includes(v.space as string) ? (v.space as SectionLook["space"]) : undefined;
        if (bg || space) looks[k] = { ...(bg ? { bg } : {}), ...(space ? { space } : {}) };
      }
    }
    next.layout = {
      order: ids(layout.order) ?? current.layout?.order,
      hidden: ids(layout.hidden) ?? current.layout?.hidden,
      titles: layout.titles !== undefined ? titles : current.layout?.titles,
      looks: layout.looks !== undefined ? looks : current.layout?.looks,
    };
  }
  const style = c.style as Record<string, unknown> | undefined;
  if (style && typeof style === "object") {
    next.style = {
      accent: isHex(style.accent) ? style.accent.toUpperCase() : undefined,
      font: typeof style.font === "string" && style.font in FONTS ? (style.font as keyof typeof FONTS) : undefined,
      buttons: ["pill", "rounded", "square"].includes(style.buttons as string) ? (style.buttons as "pill") : undefined,
      variants: cleanVariants(style.variants),
    };
  }
  const media = c.media as Record<string, unknown> | undefined;
  if (media && typeof media === "object") {
    next.media = {
      logo: isMediaUrl(media.logo) ? media.logo : undefined,
      hero: isMediaUrl(media.hero) ? media.hero : undefined,
      gallery: Array.isArray(media.gallery) ? media.gallery.filter(isMediaUrl).slice(0, 12) : current.media?.gallery,
    };
  }
  if (Array.isArray(c.blocks)) next.blocks = c.blocks.slice(0, 24).map(cleanBlock).filter(Boolean) as CustomBlock[];
  return next;
}

/** Only images uploaded to our own storage go on a site. */
export function isMediaUrl(v: unknown): v is string {
  if (typeof v !== "string" || v.length > 400) return false;
  if (!/^[\w\-./:]+$/.test(v)) return false;
  const path = "/storage/v1/object/public/site-media/";
  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
  // The project's own address (https://<ref>.supabase.co) stays valid after a
  // custom domain is set up, and photos uploaded before then keep that address.
  return (Boolean(base) && v.startsWith(base + path)) || /^https:\/\/[a-z0-9]{20}\.supabase\.co\/storage\/v1\/object\/public\/site-media\//.test(v);
}

function cleanBlock(v: unknown): CustomBlock | null {
  if (!v || typeof v !== "object") return null;
  const b = v as Record<string, unknown>;
  const id = typeof b.id === "string" && /^[a-z0-9]{4,16}$/.test(b.id) ? b.id : null;
  if (!id || typeof b.type !== "string" || !(b.type in BLOCK_TYPES)) return null;
  const title = s(b.title, 120) ?? "";
  const body = s(b.body, 3000) ?? "";
  const items = (max: number) => (Array.isArray(b.items) ? b.items.slice(0, max).filter((x) => x && typeof x === "object") as Record<string, unknown>[] : []);
  switch (b.type as CustomBlock["type"]) {
    case "text":
      return { id, type: "text", title, body };
    case "imageText":
      return { id, type: "imageText", title, body, image: isMediaUrl(b.image) ? b.image : undefined, flip: b.flip === true };
    case "gallery":
      return { id, type: "gallery", title, images: Array.isArray(b.images) ? b.images.filter(isMediaUrl).slice(0, 12) : [] };
    case "video":
      return { id, type: "video", title, url: typeof b.url === "string" && /^https:\/\/(www\.)?(youtube\.com|youtu\.be|vimeo\.com)\//.test(b.url) ? b.url.slice(0, 200) : "" };
    case "banner": {
      const link = typeof b.link === "string" && /^(https:\/\/|mailto:|tel:)[^\s"'<>]{1,300}$/.test(b.link) ? b.link : undefined;
      return { id, type: "banner", title, body: body.slice(0, 300), button: s(b.button, 30) || "Get in touch", link };
    }
    case "list":
      return { id, type: "list", title, items: items(30).map((x) => ({ name: s(x.name, 80) ?? "", detail: s(x.detail, 200) ?? "", price: s(x.price, 30) ?? "" })) };
    case "steps":
      return { id, type: "steps", title, items: items(8).map((x) => ({ name: s(x.name, 80) ?? "", detail: s(x.detail, 300) ?? "" })) };
  }
}

function cleanVariants(v: unknown): Partial<Variants> | undefined {
  if (!v || typeof v !== "object") return undefined;
  const out: Record<string, string> = {};
  for (const [part, opts] of Object.entries(VARIANT_OPTIONS)) {
    const pick = (v as Record<string, unknown>)[part];
    if (typeof pick === "string" && opts.some((o) => o.id === pick)) out[part] = pick;
  }
  return Object.keys(out).length ? (out as Partial<Variants>) : undefined;
}
