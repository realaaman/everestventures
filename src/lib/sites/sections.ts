import { PRESET_IDS, RECIPES, type PresetId } from "./presets";
import type { BlockKey, CustomBlock, FontPair, SectionId, SiteContent, TemplateId } from "./types";

// What each design puts on its home page, in its own default order.

export const SECTION_LABELS: Record<SectionId | "hero", { name: string; hint: string }> = {
  hero: { name: "Hero", hint: "The first thing people see: headline, intro and main button." },
  intro: { name: "Spotlight", hint: "A standout strip under the hero: a featured review, your numbers or a ticker." },
  highlights: { name: "Why choose us", hint: "Three reasons customers pick you, taken from your reviews." },
  about: { name: "About", hint: "Who you are, in a couple of short paragraphs." },
  services: { name: "Services", hint: "What you offer, one line each." },
  gallery: { name: "Photos", hint: "Your Google photos, when you have a few." },
  reviews: { name: "Reviews", hint: "Real Google reviews, quoted word for word." },
  faq: { name: "FAQ", hint: "Questions customers ask, answered. AI assistants quote these." },
  contact: { name: "Visit & contact", hint: "Address, hours, phone and map." },
  cta: { name: "Closing call to action", hint: "One last nudge to call or book." },
};

export const TEMPLATE_SECTIONS = {
  ...(Object.fromEntries(PRESET_IDS.map((id) => [id, RECIPES[id].order])) as Record<PresetId, SectionId[]>),
  atelier: ["intro", "about", "highlights", "services", "gallery", "reviews", "faq", "contact"],
  clarity: ["intro", "services", "about", "reviews", "faq", "contact", "cta"],
  forge: ["intro", "services", "highlights", "reviews", "about", "faq", "contact", "cta"],
  hearth: ["highlights", "about", "services", "gallery", "reviews", "faq", "contact"],
} as Record<TemplateId, SectionId[]>;

/** Sections this design shows plus the client's own blocks, in the client's order. */
export function sectionOrder(t: TemplateId, c: Pick<SiteContent, "layout" | "blocks">): BlockKey[] {
  const builtIn = TEMPLATE_SECTIONS[t];
  const custom = (c.blocks ?? []).map((b) => `b:${b.id}` as BlockKey);
  const all: BlockKey[] = [...builtIn, ...custom];
  const out = [...new Set((c.layout?.order ?? []).filter((s) => all.includes(s)))];
  builtIn.forEach((s, i) => {
    if (out.includes(s)) return;
    // Put a missing section after the one that precedes it by default.
    const prev = builtIn.slice(0, i).reverse().find((p) => out.includes(p));
    out.splice(prev ? out.indexOf(prev) + 1 : 0, 0, s);
  });
  for (const k of custom) if (!out.includes(k)) out.push(k);
  return out;
}

export const isHidden = (c: Pick<SiteContent, "layout">, s: BlockKey) => Boolean(c.layout?.hidden?.includes(s));

/** The client's own heading for a section, or the design's. */
export const titleOf = (c: Pick<SiteContent, "layout">, s: SectionId, fallback: string) => c.layout?.titles?.[s]?.trim() || fallback;

export const SECTION_IDS = Object.keys(SECTION_LABELS).filter((k) => k !== "hero") as SectionId[];
export const isSectionId = (v: unknown): v is SectionId => typeof v === "string" && (SECTION_IDS as string[]).includes(v);

/** Readable text on an accent colour. */
export function inkOn(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const x = v / 255;
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? "#111111" : "#FFFFFF";
}
export const isHex = (v: unknown): v is string => typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v);

export const isBlockKey = (v: unknown): v is BlockKey => isSectionId(v) || (typeof v === "string" && /^b:[a-z0-9]{4,16}$/.test(v));

export const BLOCK_TYPES: Record<CustomBlock["type"], { name: string; hint: string; icon: string }> = {
  text: { name: "Text", hint: "A heading and a few paragraphs.", icon: "¶" },
  imageText: { name: "Photo + text", hint: "A photo beside your words.", icon: "◧" },
  gallery: { name: "Photo gallery", hint: "A grid of your photos.", icon: "▦" },
  video: { name: "Video", hint: "A YouTube or Vimeo video.", icon: "▶" },
  banner: { name: "Big banner", hint: "A bold line and a button.", icon: "▬" },
  list: { name: "Prices / menu", hint: "Items with prices.", icon: "☰" },
  steps: { name: "How it works", hint: "Numbered steps.", icon: "①" },
};

export const FONTS: Record<FontPair, { name: string; display: string; body: string; sample: string }> = {
  classic: { name: "Elegant", display: 'var(--f-instrument), "Times New Roman", serif', body: "var(--f-inter-tight), system-ui, sans-serif", sample: "Georgia, serif" },
  modern: { name: "Clean", display: "var(--f-jakarta), system-ui, sans-serif", body: "var(--f-jakarta), system-ui, sans-serif", sample: "system-ui, sans-serif" },
  bold: { name: "Bold", display: "var(--f-bricolage), system-ui, sans-serif", body: "var(--f-inter-tight), system-ui, sans-serif", sample: "Impact, system-ui, sans-serif" },
  friendly: { name: "Friendly", display: "var(--f-fraunces), Georgia, serif", body: "var(--f-dm-sans), system-ui, sans-serif", sample: "Georgia, serif" },
};

/** Look up a section's (or block's) look. */
export const lookOf = (c: Pick<SiteContent, "layout">, k: BlockKey) => c.layout?.looks?.[k] ?? {};
