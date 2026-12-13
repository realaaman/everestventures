// Landing page copy and product snapshot shapes, plus cleaning for anything that comes from the AI or the editor.
// Pure module: used on the server and safe to test.

export const ICONS = ["spark", "leaf", "shield", "bolt", "heart", "star", "truck", "globe", "clock", "check"] as const;
export type Icon = (typeof ICONS)[number];

/** Page designs. Atlas calls these Product pages, Advertorials and Listicles; Showcase is our 3D landing page. */
export const TEMPLATES = ["showcase", "product", "advertorial", "listicle"] as const;
export type Template = (typeof TEMPLATES)[number];
export const isTemplate = (v: unknown): v is Template => (TEMPLATES as readonly unknown[]).includes(v);

export type PageContent = {
  eyebrow: string;
  headline: string;
  subheadline: string;
  cta: string;
  highlights: { icon: Icon; title: string; body: string }[];
  story: { title: string; body: string };
  specs: { label: string; value: string }[];
  faq: { q: string; a: string }[];
  closing: { title: string; body: string };
  metaDescription: string;
};

export type ProductSnap = {
  id: string; // gid://shopify/Product/...
  handle: string;
  title: string;
  vendor: string;
  productType: string;
  description: string; // plain text
  images: { url: string; alt: string }[];
  variants: { id: string; title: string; price: string; available: boolean }[]; // id is the numeric variant id
  currency: string;
  onlineStoreUrl: string | null;
};

const s = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const list = <T,>(v: unknown, max: number, each: (x: Record<string, unknown>) => T | null): T[] =>
  (Array.isArray(v) ? v : [])
    .map((x) => (x && typeof x === "object" ? each(x as Record<string, unknown>) : null))
    .filter((x): x is T => x !== null)
    .slice(0, max);

/** Clamp and shape copy from the AI or the editor. Missing pieces become empty, never invented. */
export function cleanContent(raw: unknown): PageContent {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const pair = (v: unknown, a: number, b: number) => {
    const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
    return { title: s(o.title, a), body: s(o.body, b) };
  };
  return {
    eyebrow: s(r.eyebrow, 60),
    headline: s(r.headline, 90) || "Untitled page",
    subheadline: s(r.subheadline, 240),
    cta: s(r.cta, 30) || "Add to cart",
    highlights: list(r.highlights, 6, (x) => {
      const title = s(x.title, 60);
      if (!title) return null;
      const icon = (ICONS as readonly string[]).includes(x.icon as string) ? (x.icon as Icon) : "spark";
      return { icon, title, body: s(x.body, 220) };
    }),
    story: pair(r.story, 90, 900),
    specs: list(r.specs, 12, (x) => {
      const label = s(x.label, 40);
      const value = s(x.value, 120);
      return label && value ? { label, value } : null;
    }),
    faq: list(r.faq, 8, (x) => {
      const q = s(x.q, 160);
      const a = s(x.a, 600);
      return q && a ? { q, a } : null;
    }),
    closing: pair(r.closing, 90, 240),
    metaDescription: s(r.metaDescription, 160),
  };
}

export function isAccent(v: unknown): v is string {
  return typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v);
}

/** URL-safe page slug from a product handle, with a short suffix so two pages for one product don't clash. */
export function makeSlug(handle: string, suffix: string): string {
  const base = handle.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "page";
  return `${base}-${suffix.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 6)}`;
}

export function isSlug(v: string): boolean {
  return /^[a-z0-9][a-z0-9-]{0,80}$/.test(v);
}

/** Editable text slots in the page, as "headline", "story.body", "highlights.2.title", "faq.0.a"... */
const FIELD_RE = /^(eyebrow|headline|subheadline|cta|metaDescription|story\.(title|body)|closing\.(title|body)|highlights\.[0-5]\.(title|body)|faq\.[0-7]\.(q|a)|specs\.([0-9]|1[01])\.(label|value))$/;
export const isFieldPath = (v: unknown): v is string => typeof v === "string" && FIELD_RE.test(v);

/** Read one text slot. */
export function getField(c: PageContent, path: string): string {
  let cur: unknown = c;
  for (const k of path.split(".")) cur = cur && typeof cur === "object" ? (cur as Record<string, unknown>)[k] : undefined;
  return typeof cur === "string" ? cur : "";
}

/** Write one text slot, returning cleaned copy (limits re-applied). */
export function setField(c: PageContent, path: string, value: string): PageContent {
  const next = JSON.parse(JSON.stringify(c)) as Record<string, unknown>;
  const keys = path.split(".");
  let cur: Record<string, unknown> | unknown[] = next;
  for (const k of keys.slice(0, -1)) {
    const v = (cur as Record<string, unknown>)[k];
    if (!v || typeof v !== "object") return cleanContent(next);
    cur = v as Record<string, unknown>;
  }
  (cur as Record<string, unknown>)[keys[keys.length - 1]] = value;
  return cleanContent(next);
}

const FIELD_MAX: Record<string, number> = {
  eyebrow: 60, headline: 90, subheadline: 240, cta: 30, metaDescription: 160,
  "story.title": 90, "story.body": 900, "closing.title": 90, "closing.body": 240,
  "highlights.title": 60, "highlights.body": 220, "faq.q": 160, "faq.a": 600, "specs.label": 40, "specs.value": 120,
};
/** The length limit for one text slot. */
export function fieldMax(path: string): number {
  return FIELD_MAX[path.replace(/\.\d+\./, ".")] ?? 200;
}

/** The product handle from a store product link (".../products/<handle>"), or a bare handle. */
export function handleFromInput(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim();
  const m = s.match(/\/products\/([a-z0-9][a-z0-9-]{0,254})/i);
  if (m) return m[1].toLowerCase();
  return /^[a-z0-9][a-z0-9-]{0,254}$/i.test(s) ? s.toLowerCase() : null;
}
