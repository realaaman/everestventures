import type { SectionId } from "./types";

// The design library. Every design below is rendered by one engine
// (components/sites/compose.tsx) from a recipe: which layout each part of the
// page uses, the type, the shapes and the colours. All original to Visibloom.

export type Variants = {
  header: "bar" | "center" | "float" | "split";
  hero: "split" | "cover" | "center" | "stack" | "card" | "poster" | "orbit" | "tilt" | "mesh";
  intro: "stats" | "marquee" | "quote";
  services: "cards" | "list" | "menu" | "tiles" | "columns" | "flip" | "ring";
  reviews: "cards" | "wall" | "spotlight" | "marquee" | "band" | "float";
  about: "split" | "photo" | "statement";
  highlights: "icons" | "numbers" | "chips";
  gallery: "grid" | "strip" | "mosaic" | "ring";
  faq: "accordion" | "twocol";
  contact: "split" | "card" | "band";
  cta: "band" | "card" | "split";
};

export type VariantPart = keyof Variants;

/** Every layout a part of the page can take, with the name the studio shows. */
export const VARIANT_OPTIONS: { [K in VariantPart]: { id: Variants[K]; name: string }[] } = {
  header: [{ id: "bar", name: "Classic bar" }, { id: "center", name: "Name in the middle" }, { id: "float", name: "Floating" }, { id: "split", name: "With info strip" }],
  hero: [{ id: "split", name: "Words + photo" }, { id: "cover", name: "Full-screen photo" }, { id: "center", name: "Centred + wide photo" }, { id: "stack", name: "Huge headline" }, { id: "card", name: "Photo with card" }, { id: "poster", name: "Bold poster" }, { id: "orbit", name: "3D planet orbit" }, { id: "tilt", name: "3D photo stack" }, { id: "mesh", name: "3D glow + tilted photo" }],
  intro: [{ id: "stats", name: "Numbers" }, { id: "marquee", name: "Scrolling ticker" }, { id: "quote", name: "Big review quote" }],
  services: [{ id: "cards", name: "Cards" }, { id: "list", name: "Numbered list" }, { id: "menu", name: "Menu" }, { id: "tiles", name: "Colour tiles" }, { id: "columns", name: "Columns" }, { id: "flip", name: "3D flip cards" }, { id: "ring", name: "3D spinning carousel" }],
  reviews: [{ id: "cards", name: "Cards" }, { id: "wall", name: "Wall" }, { id: "spotlight", name: "Spotlight" }, { id: "marquee", name: "Scrolling" }, { id: "band", name: "Dark band" }, { id: "float", name: "3D moving wall" }],
  about: [{ id: "split", name: "Text + reasons" }, { id: "photo", name: "Photo + text" }, { id: "statement", name: "Big statement" }],
  highlights: [{ id: "icons", name: "Icons" }, { id: "numbers", name: "Big numbers" }, { id: "chips", name: "Soft cards" }],
  gallery: [{ id: "grid", name: "Grid" }, { id: "strip", name: "Scrolling strip" }, { id: "mosaic", name: "Mosaic" }, { id: "ring", name: "3D photo carousel" }],
  faq: [{ id: "accordion", name: "Simple list" }, { id: "twocol", name: "Two columns" }],
  contact: [{ id: "split", name: "Info + map" }, { id: "card", name: "Card" }, { id: "band", name: "Dark band" }],
  cta: [{ id: "band", name: "Colour band" }, { id: "card", name: "Card" }, { id: "split", name: "Split line" }],
};

export type Recipe = {
  name: string;
  style: string;
  bestFor: string;
  /** Category words this design suits (for suggestions and the gallery filter). */
  tags: string[];
  display: string;
  body: string;
  v: Variants;
  order: SectionId[];
  radius: number;
  btn: "pill" | "rounded" | "square";
  head: { weight: number; upper?: boolean; tracking: string; italic?: boolean; scale?: number };
  shadow: "none" | "soft" | "hard";
  texture: "none" | "grain" | "dots" | "grid" | "glow" | "aurora";
  /** 3D motion: cards tilt toward the pointer, sections unfold in depth as they scroll in. */
  motion?: boolean;
  eyebrow: "text" | "pill" | "line" | "number";
  edge: "line" | "thick" | "none";
  palettes: { id: string; name: string; vars: PaletteVars }[];
};

export type PaletteVars = Record<"bg" | "surface" | "ink" | "muted" | "line" | "accent" | "accentInk" | "deep" | "deepInk", string>;

const F = {
  sora: "var(--f-sora), system-ui, sans-serif",
  manrope: "var(--f-manrope), system-ui, sans-serif",
  cormorant: 'var(--f-cormorant), "Times New Roman", serif',
  syne: "var(--f-syne), system-ui, sans-serif",
  archivo: "var(--f-archivo), system-ui, sans-serif",
  space: "var(--f-space), system-ui, sans-serif",
  dmserif: "var(--f-dmserif), Georgia, serif",
  unbounded: "var(--f-unbounded), system-ui, sans-serif",
  outfit: "var(--f-outfit), system-ui, sans-serif",
  playfair: "var(--f-playfair), Georgia, serif",
  fredoka: "var(--f-fredoka), system-ui, sans-serif",
  fraunces: "var(--f-fraunces), Georgia, serif",
  dmsans: "var(--f-dm-sans), system-ui, sans-serif",
  instrument: 'var(--f-instrument), "Times New Roman", serif',
  inter: "var(--f-inter-tight), system-ui, sans-serif",
  bricolage: "var(--f-bricolage), system-ui, sans-serif",
  jakarta: "var(--f-jakarta), system-ui, sans-serif",
};

const light = (bg: string, surface: string, ink: string, muted: string, accent: string, deep: string, accentInk = "#FFFFFF", deepInk = bg): PaletteVars => ({
  bg, surface, ink, muted, line: `color-mix(in srgb, ${ink} 12%, transparent)`, accent, accentInk, deep, deepInk,
});

export const RECIPES = {
  lumen: {
    name: "Lumen",
    style: "Bright and reassuring: airy layout, rounded photos, gentle colour.",
    bestFor: "Dentists, clinics, orthodontists, physio",
    tags: ["dent", "clinic", "orthodont", "physio", "medical", "doctor", "health", "chiro", "optom"],
    display: F.sora, body: F.manrope,
    v: { header: "bar", hero: "split", intro: "stats", services: "cards", reviews: "spotlight", about: "photo", highlights: "icons", gallery: "grid", faq: "twocol", contact: "split", cta: "card" },
    order: ["intro", "services", "about", "highlights", "reviews", "faq", "contact", "cta"],
    radius: 26, btn: "pill", head: { weight: 600, tracking: "-.03em" }, shadow: "soft", texture: "glow", eyebrow: "pill", edge: "line",
    palettes: [
      { id: "a", name: "Aqua", vars: light("#F4FAFB", "#FFFFFF", "#0B2530", "#557079", "#0FA3B1", "#0B2F3A") },
      { id: "b", name: "Lilac", vars: light("#F8F6FD", "#FFFFFF", "#1C1534", "#6A6383", "#7B5CF0", "#231A44") },
      { id: "c", name: "Coral", vars: light("#FFF7F4", "#FFFFFF", "#2B1611", "#7F625A", "#F2665A", "#3A1C16") },
    ],
  },
  ember: {
    name: "Ember",
    style: "Moody dining room: dark, candle-warm, elegant serif and a real menu.",
    bestFor: "Restaurants, wine bars, steakhouses, bistros",
    tags: ["restaurant", "bistro", "steak", "wine", "bar", "grill", "dining", "sushi", "italian", "food"],
    display: F.cormorant, body: F.manrope,
    v: { header: "center", hero: "cover", intro: "quote", services: "menu", reviews: "band", about: "photo", highlights: "numbers", gallery: "mosaic", faq: "accordion", contact: "card", cta: "band" },
    order: ["intro", "about", "services", "gallery", "reviews", "highlights", "faq", "contact"],
    radius: 2, btn: "square", head: { weight: 500, tracking: "-.01em", scale: 1.15 }, shadow: "none", texture: "grain", eyebrow: "line", edge: "line",
    palettes: [
      { id: "a", name: "Candle", vars: { bg: "#14110E", surface: "#1D1915", ink: "#F2E8DA", muted: "#B3A691", line: "rgba(242,232,218,.14)", accent: "#D9A55B", accentInk: "#14110E", deep: "#0C0A08", deepInk: "#F2E8DA" } },
      { id: "b", name: "Bordeaux", vars: { bg: "#1A0F12", surface: "#24161A", ink: "#F5E9E4", muted: "#BBA2A0", line: "rgba(245,233,228,.14)", accent: "#C7685F", accentInk: "#FFFFFF", deep: "#10090B", deepInk: "#F5E9E4" } },
      { id: "c", name: "Linen", vars: light("#F3EDE3", "#FBF8F2", "#1E1912", "#6F6555", "#8A5A2B", "#1E1912") },
    ],
  },
  petal: {
    name: "Petal",
    style: "Soft and romantic: floating cards, italic serif, blush tones.",
    bestFor: "Florists, bridal, nail and beauty salons",
    tags: ["florist", "flower", "bridal", "wedding", "nail", "beauty", "lash", "brow", "boutique"],
    display: F.playfair, body: F.dmsans,
    v: { header: "float", hero: "card", intro: "marquee", services: "columns", reviews: "wall", about: "statement", highlights: "chips", gallery: "mosaic", faq: "accordion", contact: "card", cta: "card" },
    order: ["intro", "about", "services", "gallery", "reviews", "highlights", "faq", "contact", "cta"],
    radius: 30, btn: "pill", head: { weight: 500, tracking: "-.02em", italic: true }, shadow: "soft", texture: "glow", eyebrow: "text", edge: "none",
    palettes: [
      { id: "a", name: "Blush", vars: light("#FBF3F1", "#FFFFFF", "#33201F", "#86686A", "#C9677A", "#3B2226") },
      { id: "b", name: "Peony", vars: light("#FDF2F7", "#FFFFFF", "#2E1424", "#866176", "#B3367A", "#3A1730") },
      { id: "c", name: "Sage bloom", vars: light("#F3F5EF", "#FFFFFF", "#1F271F", "#657065", "#6E8B5E", "#25301F") },
    ],
  },
  torque: {
    name: "Torque",
    style: "Loud and mechanical: condensed caps, hard shadows, hazard colours.",
    bestFor: "Auto repair, tyres, towing, body shops",
    tags: ["auto", "car", "mechanic", "tire", "tyre", "towing", "body shop", "garage", "transmission", "brake", "oil"],
    display: F.archivo, body: F.inter,
    v: { header: "bar", hero: "poster", intro: "marquee", services: "tiles", reviews: "cards", about: "split", highlights: "numbers", gallery: "strip", faq: "twocol", contact: "band", cta: "band" },
    order: ["intro", "services", "highlights", "reviews", "about", "gallery", "faq", "contact", "cta"],
    radius: 0, btn: "square", head: { weight: 900, upper: true, tracking: "-.01em", scale: 1.05 }, shadow: "hard", texture: "grid", eyebrow: "number", edge: "thick",
    palettes: [
      { id: "a", name: "Hazard", vars: light("#F2F0EA", "#FFFFFF", "#0D0D0D", "#55534D", "#FFC400", "#0D0D0D", "#0D0D0D", "#FFC400") },
      { id: "b", name: "Redline", vars: light("#F1F1F1", "#FFFFFF", "#0E0E10", "#55555B", "#E5251B", "#0E0E10") },
      { id: "c", name: "Diesel", vars: { bg: "#111214", surface: "#1A1C1F", ink: "#F1F1EE", muted: "#A4A6A3", line: "rgba(241,241,238,.16)", accent: "#FF6A13", accentInk: "#111214", deep: "#000000", deepInk: "#F1F1EE" } },
    ],
  },
  counsel: {
    name: "Counsel",
    style: "Established and serious: classic serif, navy and brass, numbered services.",
    bestFor: "Law firms, notaries, financial advisers",
    tags: ["law", "attorney", "lawyer", "legal", "notary", "advis", "wealth", "financ", "insur"],
    display: F.dmserif, body: F.manrope,
    v: { header: "split", hero: "stack", intro: "stats", services: "list", reviews: "spotlight", about: "split", highlights: "numbers", gallery: "grid", faq: "twocol", contact: "split", cta: "split" },
    order: ["intro", "services", "about", "reviews", "highlights", "faq", "contact", "cta"],
    radius: 4, btn: "rounded", head: { weight: 400, tracking: "-.015em", scale: 1.1 }, shadow: "none", texture: "none", eyebrow: "line", edge: "line",
    palettes: [
      { id: "a", name: "Navy & brass", vars: light("#F6F4EF", "#FFFFFF", "#0F1A2B", "#5B6472", "#A0783A", "#0F1A2B") },
      { id: "b", name: "Oxblood", vars: light("#F7F3F1", "#FFFFFF", "#24130F", "#6E5F59", "#7A2A22", "#24130F") },
      { id: "c", name: "Charcoal", vars: light("#F3F3F2", "#FFFFFF", "#18191B", "#5E6064", "#2F5D50", "#18191B") },
    ],
  },
  crumb: {
    name: "Crumb",
    style: "Cosy and handmade: soft serif, paper texture, a chalkboard-style menu.",
    bestFor: "Cafés, bakeries, coffee roasters, delis",
    tags: ["cafe", "café", "coffee", "bake", "bakery", "deli", "pastry", "donut", "bagel", "tea", "brunch"],
    display: F.fraunces, body: F.dmsans,
    v: { header: "bar", hero: "split", intro: "marquee", services: "menu", reviews: "wall", about: "photo", highlights: "chips", gallery: "mosaic", faq: "accordion", contact: "card", cta: "card" },
    order: ["intro", "services", "about", "gallery", "reviews", "highlights", "faq", "contact"],
    radius: 18, btn: "pill", head: { weight: 600, tracking: "-.02em" }, shadow: "soft", texture: "grain", eyebrow: "text", edge: "line",
    palettes: [
      { id: "a", name: "Toast", vars: light("#F7EFE3", "#FFFAF2", "#2C1E12", "#7A6550", "#B5652B", "#2C1E12") },
      { id: "b", name: "Matcha", vars: light("#F1F2E6", "#FBFBF4", "#1F2416", "#636A55", "#6F8A3A", "#1F2416") },
      { id: "c", name: "Espresso", vars: { bg: "#1F1712", surface: "#2A201A", ink: "#F4EADD", muted: "#BBA996", line: "rgba(244,234,221,.15)", accent: "#E0A15E", accentInk: "#1F1712", deep: "#140F0B", deepInk: "#F4EADD" } },
    ],
  },
  pulse: {
    name: "Pulse",
    style: "High energy: dark gym look, wide type, neon accent, punchy tiles.",
    bestFor: "Gyms, CrossFit, martial arts, personal trainers",
    tags: ["gym", "fitness", "crossfit", "trainer", "boxing", "martial", "karate", "jiu", "pilates", "sport"],
    display: F.unbounded, body: F.outfit,
    v: { header: "float", hero: "cover", intro: "marquee", services: "tiles", reviews: "marquee", about: "statement", highlights: "numbers", gallery: "strip", faq: "accordion", contact: "band", cta: "band" },
    order: ["intro", "services", "about", "highlights", "reviews", "gallery", "faq", "contact", "cta"],
    radius: 14, btn: "pill", head: { weight: 700, upper: true, tracking: "-.02em", scale: .92 }, shadow: "none", texture: "grid", eyebrow: "pill", edge: "line",
    palettes: [
      { id: "a", name: "Volt", vars: { bg: "#0B0C0E", surface: "#15171B", ink: "#F3F5F2", muted: "#9DA29B", line: "rgba(243,245,242,.13)", accent: "#C6FF3D", accentInk: "#0B0C0E", deep: "#000000", deepInk: "#F3F5F2" } },
      { id: "b", name: "Heat", vars: { bg: "#0E0B0B", surface: "#191414", ink: "#F7F1EF", muted: "#A99E9B", line: "rgba(247,241,239,.13)", accent: "#FF3D2E", accentInk: "#FFFFFF", deep: "#000000", deepInk: "#F7F1EF" } },
      { id: "c", name: "Ice", vars: light("#EEF2F5", "#FFFFFF", "#0A1118", "#4F5A64", "#0077FF", "#0A1118") },
    ],
  },
  haven: {
    name: "Haven",
    style: "Calm and spacious: centred headlines, wide photography, sage tones.",
    bestFor: "Real estate, interior design, home staging",
    tags: ["real estate", "realtor", "property", "interior", "home", "staging", "architect", "mortgage"],
    display: F.instrument, body: F.manrope,
    v: { header: "center", hero: "center", intro: "stats", services: "columns", reviews: "spotlight", about: "photo", highlights: "icons", gallery: "mosaic", faq: "twocol", contact: "split", cta: "split" },
    order: ["intro", "about", "services", "gallery", "reviews", "highlights", "faq", "contact", "cta"],
    radius: 6, btn: "rounded", head: { weight: 400, tracking: "-.02em", scale: 1.2 }, shadow: "none", texture: "none", eyebrow: "text", edge: "line",
    palettes: [
      { id: "a", name: "Sage", vars: light("#F2F3EE", "#FBFBF8", "#1D231E", "#606960", "#5E7A62", "#1D231E") },
      { id: "b", name: "Sand", vars: light("#F5F0E8", "#FCFAF6", "#26201A", "#72685C", "#A1764B", "#26201A") },
      { id: "c", name: "Slate", vars: light("#EFF1F3", "#FAFBFC", "#161B21", "#5B636D", "#3D5A80", "#161B21") },
    ],
  },
  noir: {
    name: "Noir",
    style: "Edgy and cool: black canvas, geometric type, scrolling ticker, review wall.",
    bestFor: "Barbers, tattoo studios, streetwear, vinyl shops",
    tags: ["barber", "tattoo", "piercing", "streetwear", "vinyl", "skate", "sneaker"],
    display: F.syne, body: F.space,
    v: { header: "bar", hero: "stack", intro: "marquee", services: "list", reviews: "wall", about: "split", highlights: "numbers", gallery: "mosaic", faq: "accordion", contact: "band", cta: "band" },
    order: ["intro", "services", "gallery", "reviews", "about", "highlights", "faq", "contact", "cta"],
    radius: 0, btn: "square", head: { weight: 800, upper: true, tracking: "-.03em" }, shadow: "none", texture: "grain", eyebrow: "number", edge: "line",
    palettes: [
      { id: "a", name: "Ink", vars: { bg: "#0A0A0A", surface: "#141414", ink: "#F2F0EB", muted: "#9A978F", line: "rgba(242,240,235,.14)", accent: "#E8E2D4", accentInk: "#0A0A0A", deep: "#000000", deepInk: "#F2F0EB" } },
      { id: "b", name: "Blood", vars: { bg: "#0B0909", surface: "#151111", ink: "#F3EEEC", muted: "#A0938F", line: "rgba(243,238,236,.14)", accent: "#D7261E", accentInk: "#FFFFFF", deep: "#000000", deepInk: "#F3EEEC" } },
      { id: "c", name: "Bone", vars: light("#ECE8DF", "#F6F3EC", "#0F0F0E", "#5C5A54", "#0F0F0E", "#0F0F0E", "#ECE8DF", "#ECE8DF") },
    ],
  },
  serene: {
    name: "Serene",
    style: "Slow and restful: whisper-light serif, lots of air, lavender calm.",
    bestFor: "Spas, massage, yoga, wellness, acupuncture",
    tags: ["spa", "massage", "yoga", "wellness", "acupunct", "meditat", "facial", "skin", "esthetic", "reiki"],
    display: F.cormorant, body: F.outfit,
    v: { header: "center", hero: "center", intro: "quote", services: "columns", reviews: "spotlight", about: "statement", highlights: "chips", gallery: "strip", faq: "accordion", contact: "card", cta: "card" },
    order: ["intro", "about", "services", "highlights", "gallery", "reviews", "faq", "contact", "cta"],
    radius: 40, btn: "pill", head: { weight: 400, tracking: "-.01em", scale: 1.25 }, shadow: "soft", texture: "glow", eyebrow: "text", edge: "none",
    palettes: [
      { id: "a", name: "Lavender", vars: light("#F6F4F9", "#FFFFFF", "#26203A", "#726B85", "#8A74C4", "#2C2442") },
      { id: "b", name: "Eucalyptus", vars: light("#F2F6F4", "#FFFFFF", "#18291F", "#5E7065", "#4C8C6E", "#1B3026") },
      { id: "c", name: "Clay", vars: light("#F8F2EE", "#FFFFFF", "#2E1F18", "#7C685E", "#B87457", "#36241B") },
    ],
  },
  brick: {
    name: "Brick",
    style: "Solid and dependable: bold grotesk, numbered reasons, square corners.",
    bestFor: "Contractors, roofers, builders, landscapers",
    tags: ["contractor", "construct", "roof", "builder", "landscap", "remodel", "concrete", "fence", "deck", "masonry", "paving"],
    display: F.space, body: F.inter,
    v: { header: "bar", hero: "split", intro: "stats", services: "tiles", reviews: "cards", about: "photo", highlights: "numbers", gallery: "grid", faq: "twocol", contact: "split", cta: "band" },
    order: ["intro", "services", "highlights", "gallery", "reviews", "about", "faq", "contact", "cta"],
    radius: 3, btn: "square", head: { weight: 700, tracking: "-.035em" }, shadow: "hard", texture: "none", eyebrow: "number", edge: "thick",
    palettes: [
      { id: "a", name: "Rust", vars: light("#F3EFE9", "#FFFFFF", "#1B1612", "#625950", "#C4511F", "#1B1612") },
      { id: "b", name: "Evergreen", vars: light("#EFF2EE", "#FFFFFF", "#141C17", "#59625C", "#2D6A4F", "#141C17") },
      { id: "c", name: "Steel", vars: light("#EEF1F4", "#FFFFFF", "#11171E", "#56606B", "#2B59C3", "#11171E") },
    ],
  },
  paws: {
    name: "Paws",
    style: "Playful and kind: chunky rounded type, bubbly cards, sunny colours.",
    bestFor: "Groomers, vets, dog walkers, pet shops",
    tags: ["pet", "dog", "cat", "groom", "vet", "kennel", "boarding", "animal", "walker"],
    display: F.fredoka, body: F.dmsans,
    v: { header: "float", hero: "card", intro: "marquee", services: "cards", reviews: "cards", about: "photo", highlights: "chips", gallery: "mosaic", faq: "accordion", contact: "card", cta: "card" },
    order: ["intro", "services", "about", "highlights", "gallery", "reviews", "faq", "contact", "cta"],
    radius: 32, btn: "pill", head: { weight: 600, tracking: "-.01em" }, shadow: "hard", texture: "dots", eyebrow: "pill", edge: "thick",
    palettes: [
      { id: "a", name: "Sunny", vars: light("#FFF8E8", "#FFFFFF", "#22201A", "#6E6A5E", "#FF8A3D", "#22201A") },
      { id: "b", name: "Bubblegum", vars: light("#FFF2F6", "#FFFFFF", "#2A1820", "#7D6470", "#F0508C", "#2A1820") },
      { id: "c", name: "Lagoon", vars: light("#EFFAF8", "#FFFFFF", "#10221F", "#5A6F6B", "#13A89E", "#10221F") },
    ],
  },
  ledger: {
    name: "Ledger",
    style: "Precise and calm: grid paper, tidy numbers, deep green trust.",
    bestFor: "Accountants, bookkeepers, tax prep, consultants",
    tags: ["account", "bookkeep", "tax", "cpa", "payroll", "consult", "audit"],
    display: F.manrope, body: F.manrope,
    v: { header: "split", hero: "split", intro: "stats", services: "list", reviews: "cards", about: "split", highlights: "icons", gallery: "grid", faq: "twocol", contact: "split", cta: "split" },
    order: ["intro", "services", "about", "reviews", "highlights", "faq", "contact", "cta"],
    radius: 10, btn: "rounded", head: { weight: 700, tracking: "-.035em" }, shadow: "soft", texture: "grid", eyebrow: "pill", edge: "line",
    palettes: [
      { id: "a", name: "Evergreen", vars: light("#F5F7F5", "#FFFFFF", "#0F1F18", "#56665E", "#1A7F5A", "#0F2A1F") },
      { id: "b", name: "Ink blue", vars: light("#F4F6FA", "#FFFFFF", "#0E1730", "#556079", "#2C4BD6", "#0E1730") },
      { id: "c", name: "Graphite", vars: light("#F5F5F4", "#FFFFFF", "#161616", "#5E5E5B", "#E0663B", "#161616") },
    ],
  },
  spark: {
    name: "Spark",
    style: "Fast and on-call: floating nav, electric accent, big tap-to-call.",
    bestFor: "Electricians, plumbers, HVAC, locksmiths",
    tags: ["electric", "plumb", "hvac", "heating", "cooling", "air con", "locksmith", "drain", "water heater", "handyman", "appliance"],
    display: F.bricolage, body: F.outfit,
    v: { header: "float", hero: "poster", intro: "stats", services: "cards", reviews: "band", about: "split", highlights: "icons", gallery: "strip", faq: "twocol", contact: "band", cta: "band" },
    order: ["intro", "services", "highlights", "reviews", "about", "faq", "contact", "cta"],
    radius: 20, btn: "pill", head: { weight: 800, tracking: "-.045em" }, shadow: "soft", texture: "dots", eyebrow: "pill", edge: "line",
    palettes: [
      { id: "a", name: "Electric", vars: light("#F2F5FF", "#FFFFFF", "#0A1230", "#525B78", "#2E5BFF", "#0A1230") },
      { id: "b", name: "Copper", vars: light("#FBF4EE", "#FFFFFF", "#221409", "#75614F", "#E26A12", "#221409") },
      { id: "c", name: "Teal", vars: light("#EFF8F7", "#FFFFFF", "#0B2422", "#526B68", "#0C9488", "#0B2422") },
    ],
  },
  atrium: {
    name: "Atrium",
    style: "Gallery minimal: monochrome, huge type, hairline rules, nothing extra.",
    bestFor: "Architects, photographers, galleries, designers",
    tags: ["architect", "photograph", "gallery", "design", "studio", "art", "frame", "print"],
    display: F.instrument, body: F.inter,
    v: { header: "split", hero: "stack", intro: "quote", services: "list", reviews: "spotlight", about: "statement", highlights: "numbers", gallery: "mosaic", faq: "accordion", contact: "split", cta: "split" },
    order: ["intro", "gallery", "about", "services", "reviews", "highlights", "faq", "contact"],
    radius: 0, btn: "square", head: { weight: 400, tracking: "-.035em", scale: 1.3 }, shadow: "none", texture: "none", eyebrow: "number", edge: "line",
    palettes: [
      { id: "a", name: "Paper", vars: light("#F7F7F5", "#FFFFFF", "#111111", "#6B6B68", "#111111", "#111111", "#F7F7F5", "#F7F7F5") },
      { id: "b", name: "Night", vars: { bg: "#0F0F0F", surface: "#171717", ink: "#EDEDEB", muted: "#8E8E8A", line: "rgba(237,237,235,.14)", accent: "#EDEDEB", accentInk: "#0F0F0F", deep: "#000000", deepInk: "#EDEDEB" } },
      { id: "c", name: "Signal", vars: light("#F4F3EF", "#FFFFFF", "#141414", "#686660", "#FF4F00", "#141414") },
    ],
  },
  tide: {
    name: "Tide",
    style: "Sun-washed and laid back: full-bleed photo, soft gradient, beachy hues.",
    bestFor: "Surf and dive shops, tours, boat rentals, beach bars",
    tags: ["surf", "dive", "tour", "boat", "kayak", "beach", "travel", "charter", "rental", "bike"],
    display: F.syne, body: F.outfit,
    v: { header: "float", hero: "cover", intro: "marquee", services: "columns", reviews: "marquee", about: "photo", highlights: "icons", gallery: "strip", faq: "accordion", contact: "card", cta: "band" },
    order: ["intro", "services", "gallery", "about", "reviews", "highlights", "faq", "contact", "cta"],
    radius: 24, btn: "pill", head: { weight: 700, tracking: "-.03em" }, shadow: "soft", texture: "glow", eyebrow: "pill", edge: "none",
    palettes: [
      { id: "a", name: "Lagoon", vars: light("#F1F8F8", "#FFFFFF", "#0D2A2E", "#557074", "#0E9AA7", "#0D2A2E") },
      { id: "b", name: "Sunset", vars: light("#FFF5EE", "#FFFFFF", "#2E1A12", "#80675A", "#F2733A", "#2E1A12") },
      { id: "c", name: "Palm", vars: light("#F2F6EE", "#FFFFFF", "#17261A", "#5E6E60", "#3E8E41", "#17261A") },
    ],
  },
  vita: {
    name: "Vita",
    style: "Clinical clean: crisp sans, clear cards, mint freshness, easy booking.",
    bestFor: "Medical clinics, pharmacies, urgent care, labs",
    tags: ["pharm", "urgent", "lab", "medical", "clinic", "pediatric", "dermat", "therap", "hearing", "podiat"],
    display: F.jakarta, body: F.jakarta,
    v: { header: "bar", hero: "card", intro: "stats", services: "cards", reviews: "cards", about: "split", highlights: "icons", gallery: "grid", faq: "twocol", contact: "split", cta: "card" },
    order: ["intro", "services", "highlights", "about", "reviews", "faq", "contact", "cta"],
    radius: 16, btn: "rounded", head: { weight: 700, tracking: "-.03em" }, shadow: "soft", texture: "none", eyebrow: "pill", edge: "line",
    palettes: [
      { id: "a", name: "Mint", vars: light("#F2F9F7", "#FFFFFF", "#0C231E", "#54706A", "#10A37F", "#0C2E27") },
      { id: "b", name: "Sky", vars: light("#F2F7FD", "#FFFFFF", "#0B1C33", "#53657D", "#1D7AE0", "#0B1C33") },
      { id: "c", name: "Rose", vars: light("#FDF4F6", "#FFFFFF", "#2A1119", "#7B5C66", "#D6456F", "#2A1119") },
    ],
  },
  taproom: {
    name: "Taproom",
    style: "Craft and character: deep green and cream, stacked type, drinks menu.",
    bestFor: "Breweries, pubs, cocktail bars, distilleries",
    tags: ["brew", "pub", "taproom", "cocktail", "distill", "beer", "tavern", "lounge"],
    display: F.bricolage, body: F.dmsans,
    v: { header: "center", hero: "cover", intro: "marquee", services: "menu", reviews: "band", about: "photo", highlights: "numbers", gallery: "mosaic", faq: "accordion", contact: "card", cta: "band" },
    order: ["intro", "services", "about", "gallery", "reviews", "highlights", "faq", "contact"],
    radius: 8, btn: "rounded", head: { weight: 800, upper: true, tracking: "-.02em" }, shadow: "none", texture: "grain", eyebrow: "line", edge: "line",
    palettes: [
      { id: "a", name: "Bottle green", vars: { bg: "#13231B", surface: "#1A2E24", ink: "#F1EAD8", muted: "#B0AD98", line: "rgba(241,234,216,.15)", accent: "#E9B949", accentInk: "#13231B", deep: "#0B1611", deepInk: "#F1EAD8" } },
      { id: "b", name: "Amber", vars: light("#F6EEDF", "#FCF7EE", "#22180C", "#6F6350", "#C77B12", "#22180C") },
      { id: "c", name: "Stout", vars: { bg: "#151210", surface: "#1F1A17", ink: "#EFE6DA", muted: "#AA9E90", line: "rgba(239,230,218,.15)", accent: "#D9693B", accentInk: "#FFFFFF", deep: "#0A0807", deepInk: "#EFE6DA" } },
    ],
  },
  sprout: {
    name: "Sprout",
    style: "Cheerful and safe: bright blocks, rounded everything, big friendly type.",
    bestFor: "Daycares, tutoring, kids' classes, music schools",
    tags: ["daycare", "child", "kid", "tutor", "school", "preschool", "music", "dance", "learning", "camp"],
    display: F.fredoka, body: F.outfit,
    v: { header: "bar", hero: "split", intro: "stats", services: "tiles", reviews: "cards", about: "photo", highlights: "chips", gallery: "mosaic", faq: "accordion", contact: "card", cta: "card" },
    order: ["intro", "services", "about", "highlights", "reviews", "gallery", "faq", "contact", "cta"],
    radius: 28, btn: "pill", head: { weight: 600, tracking: "-.015em" }, shadow: "hard", texture: "dots", eyebrow: "pill", edge: "thick",
    palettes: [
      { id: "a", name: "Crayon", vars: light("#FFFBEF", "#FFFFFF", "#1E1B3A", "#615E7C", "#5B5BF0", "#1E1B3A") },
      { id: "b", name: "Garden", vars: light("#F3FAEF", "#FFFFFF", "#15281A", "#5A6E5F", "#2FA84F", "#15281A") },
      { id: "c", name: "Berry", vars: light("#FFF4F2", "#FFFFFF", "#2B1530", "#76607A", "#E5484D", "#2B1530") },
    ],
  },
  luxe: {
    name: "Luxe",
    style: "Premium and polished: black and champagne, refined serif, slow reveals.",
    bestFor: "Car detailing, jewellers, med spas, tailors",
    tags: ["detail", "jewel", "watch", "med spa", "aesthetic", "tailor", "limo", "chauffeur", "luxury", "boutique"],
    display: F.playfair, body: F.inter,
    v: { header: "center", hero: "cover", intro: "quote", services: "list", reviews: "spotlight", about: "statement", highlights: "numbers", gallery: "strip", faq: "accordion", contact: "card", cta: "split" },
    order: ["intro", "about", "services", "gallery", "reviews", "highlights", "faq", "contact", "cta"],
    radius: 2, btn: "square", head: { weight: 400, tracking: "-.01em", scale: 1.12 }, shadow: "none", texture: "grain", eyebrow: "line", edge: "line",
    palettes: [
      { id: "a", name: "Champagne", vars: { bg: "#0D0D0E", surface: "#161618", ink: "#EEE9DF", muted: "#A39E93", line: "rgba(238,233,223,.13)", accent: "#CDB27C", accentInk: "#0D0D0E", deep: "#000000", deepInk: "#EEE9DF" } },
      { id: "b", name: "Pearl", vars: light("#F5F2EC", "#FCFBF8", "#18161A", "#6E6A66", "#9C7A3C", "#18161A") },
      { id: "c", name: "Emerald", vars: { bg: "#0B1712", surface: "#12211A", ink: "#ECE8DC", muted: "#A0A596", line: "rgba(236,232,220,.13)", accent: "#C9A85B", accentInk: "#0B1712", deep: "#050B08", deepInk: "#ECE8DC" } },
    ],
  },
  fresh: {
    name: "Fresh",
    style: "Clean and sparkling: bright whites, bubbly accents, before-you-know-it booking.",
    bestFor: "Cleaning services, laundromats, car washes, pool care",
    tags: ["clean", "maid", "laundr", "dry clean", "car wash", "pool", "window", "carpet", "pressure wash", "janitor"],
    display: F.outfit, body: F.outfit,
    v: { header: "float", hero: "center", intro: "stats", services: "cards", reviews: "marquee", about: "photo", highlights: "icons", gallery: "grid", faq: "twocol", contact: "split", cta: "card" },
    order: ["intro", "services", "highlights", "about", "reviews", "faq", "contact", "cta"],
    radius: 22, btn: "pill", head: { weight: 700, tracking: "-.04em" }, shadow: "soft", texture: "glow", eyebrow: "pill", edge: "none",
    palettes: [
      { id: "a", name: "Splash", vars: light("#F3F8FF", "#FFFFFF", "#0A1A33", "#53627A", "#1C8CFF", "#0A1A33") },
      { id: "b", name: "Lime", vars: light("#F6FBEF", "#FFFFFF", "#132310", "#5B6D57", "#5DB124", "#132310") },
      { id: "c", name: "Citrus", vars: light("#FFF9EE", "#FFFFFF", "#2A1C08", "#7A6A50", "#FF9F1C", "#2A1C08") },
    ],
  },
  orbit: {
    name: "Orbit",
    style: "3D and alive: your services orbit a glowing planet, cards tilt as you move.",
    bestFor: "Phone and computer repair, IT support, gaming lounges, tech shops",
    tags: ["phone repair", "computer", "it support", "tech", "gaming", "electronics", "repair shop", "laptop", "esports"],
    display: F.unbounded, body: F.space,
    v: { header: "float", hero: "orbit", intro: "marquee", services: "ring", reviews: "float", about: "statement", highlights: "numbers", gallery: "ring", faq: "twocol", contact: "card", cta: "card" },
    order: ["intro", "services", "about", "highlights", "reviews", "gallery", "faq", "contact", "cta"],
    radius: 20, btn: "pill", head: { weight: 600, tracking: "-.04em", scale: .9 }, shadow: "soft", texture: "aurora", eyebrow: "pill", edge: "none", motion: true,
    palettes: [
      { id: "a", name: "Deep space", vars: { bg: "#07071A", surface: "#11122B", ink: "#EEF0FF", muted: "#9DA2C9", line: "rgba(238,240,255,.12)", accent: "#7C5CFF", accentInk: "#FFFFFF", deep: "#030312", deepInk: "#EEF0FF" } },
      { id: "b", name: "Cyber", vars: { bg: "#03100F", surface: "#0B1E1C", ink: "#E6FFF9", muted: "#8FB7AE", line: "rgba(230,255,249,.12)", accent: "#00E0B0", accentInk: "#03100F", deep: "#010807", deepInk: "#E6FFF9" } },
      { id: "c", name: "Solar", vars: { bg: "#120805", surface: "#21110B", ink: "#FFF1E8", muted: "#C4A291", line: "rgba(255,241,232,.12)", accent: "#FF6A2B", accentInk: "#FFFFFF", deep: "#090302", deepInk: "#FFF1E8" } },
    ],
  },
  prism: {
    name: "Prism",
    style: "Soft 3D glass: glowing colour clouds, floating glass shapes, cards that flip.",
    bestFor: "Med spas, aesthetics, skin clinics, cosmetic dentists",
    tags: ["med spa", "aesthetic", "skin", "botox", "laser", "cosmetic", "facial", "dermatolog", "injector"],
    display: F.jakarta, body: F.jakarta,
    v: { header: "float", hero: "mesh", intro: "stats", services: "flip", reviews: "cards", about: "photo", highlights: "chips", gallery: "ring", faq: "accordion", contact: "card", cta: "card" },
    order: ["intro", "services", "about", "reviews", "highlights", "gallery", "faq", "contact", "cta"],
    radius: 28, btn: "pill", head: { weight: 700, tracking: "-.045em" }, shadow: "soft", texture: "aurora", eyebrow: "pill", edge: "none", motion: true,
    palettes: [
      { id: "a", name: "Iris", vars: light("#F7F5FF", "#FFFFFF", "#17123A", "#686489", "#8B5CF6", "#17123A") },
      { id: "b", name: "Rosé", vars: light("#FFF5F7", "#FFFFFF", "#3A1220", "#8C6470", "#EC4F82", "#3A1220") },
      { id: "c", name: "Mint", vars: light("#F2FBF8", "#FFFFFF", "#0D2A22", "#5D7A70", "#14B88A", "#0D2A22") },
    ],
  },
  depth: {
    name: "Depth",
    style: "Architectural 3D: layered photos you can tilt, deep shadows, crisp grid.",
    bestFor: "Interior designers, architects, furniture stores, kitchen and bath showrooms",
    tags: ["interior", "architect", "furniture", "kitchen", "bath", "showroom", "cabinet", "flooring", "tile", "design studio"],
    display: F.archivo, body: F.inter,
    v: { header: "split", hero: "tilt", intro: "stats", services: "flip", reviews: "spotlight", about: "photo", highlights: "numbers", gallery: "ring", faq: "twocol", contact: "split", cta: "split" },
    order: ["intro", "services", "gallery", "about", "highlights", "reviews", "faq", "contact", "cta"],
    radius: 4, btn: "square", head: { weight: 700, tracking: "-.035em", upper: true, scale: .92 }, shadow: "soft", texture: "grid", eyebrow: "number", edge: "line", motion: true,
    palettes: [
      { id: "a", name: "Concrete", vars: light("#EDECE8", "#F7F6F3", "#141414", "#66645F", "#C2410C", "#141414") },
      { id: "b", name: "Walnut", vars: light("#F1EBE3", "#FAF6F0", "#1F1711", "#76685A", "#8B5A2B", "#1F1711") },
      { id: "c", name: "Night", vars: { bg: "#0E0F11", surface: "#17191C", ink: "#EDEDEA", muted: "#9C9D98", line: "rgba(237,237,234,.12)", accent: "#E8B04B", accentInk: "#0E0F11", deep: "#050506", deepInk: "#EDEDEA" } },
    ],
  },
  nova: {
    name: "Nova",
    style: "After dark in 3D: neon glow, a moving wall of reviews, spinning carousels.",
    bestFor: "Nightclubs, lounges, karaoke, event venues, escape rooms",
    tags: ["night club", "nightclub", "lounge", "karaoke", "event venue", "escape room", "club", "hookah", "arcade", "bowling"],
    display: F.syne, body: F.space,
    v: { header: "center", hero: "mesh", intro: "marquee", services: "ring", reviews: "float", about: "statement", highlights: "chips", gallery: "ring", faq: "accordion", contact: "band", cta: "band" },
    order: ["intro", "services", "gallery", "reviews", "about", "highlights", "faq", "contact", "cta"],
    radius: 18, btn: "pill", head: { weight: 800, tracking: "-.03em", upper: true }, shadow: "soft", texture: "aurora", eyebrow: "line", edge: "none", motion: true,
    palettes: [
      { id: "a", name: "Neon", vars: { bg: "#0A0614", surface: "#150E24", ink: "#F6EEFF", muted: "#AC9BC6", line: "rgba(246,238,255,.12)", accent: "#FF2E93", accentInk: "#FFFFFF", deep: "#04020A", deepInk: "#F6EEFF" } },
      { id: "b", name: "Laser", vars: { bg: "#04090F", surface: "#0B1520", ink: "#E8F6FF", muted: "#8EA8BC", line: "rgba(232,246,255,.12)", accent: "#21D4FD", accentInk: "#04090F", deep: "#010306", deepInk: "#E8F6FF" } },
      { id: "c", name: "Gold rush", vars: { bg: "#0C0A04", surface: "#1A160A", ink: "#FFF8E5", muted: "#BDB08C", line: "rgba(255,248,229,.12)", accent: "#FFC531", accentInk: "#0C0A04", deep: "#050402", deepInk: "#FFF8E5" } },
    ],
  },
  glide: {
    name: "Glide",
    style: "Showroom 3D: a floating photo stack, a turning photo carousel, sleek motion.",
    bestFor: "Car dealers, e-bike and motorbike shops, boat sales, golf carts",
    tags: ["dealer", "dealership", "motorcycle", "e-bike", "ebike", "bike shop", "scooter", "boat", "golf cart", "car sales"],
    display: F.sora, body: F.inter,
    v: { header: "bar", hero: "tilt", intro: "stats", services: "ring", reviews: "marquee", about: "split", highlights: "icons", gallery: "ring", faq: "twocol", contact: "card", cta: "band" },
    order: ["intro", "gallery", "services", "highlights", "reviews", "about", "faq", "contact", "cta"],
    radius: 16, btn: "rounded", head: { weight: 700, tracking: "-.045em" }, shadow: "soft", texture: "glow", eyebrow: "text", edge: "line", motion: true,
    palettes: [
      { id: "a", name: "Chrome", vars: light("#F2F4F7", "#FFFFFF", "#0B1220", "#5B6475", "#E11D2E", "#0B1220") },
      { id: "b", name: "Racing", vars: light("#F1F5F2", "#FFFFFF", "#0E1E15", "#5A6B60", "#0F8A4A", "#0E1E15") },
      { id: "c", name: "Midnight", vars: { bg: "#0A0D14", surface: "#121725", ink: "#ECF0F8", muted: "#97A0B4", line: "rgba(236,240,248,.12)", accent: "#3B82F6", accentInk: "#FFFFFF", deep: "#04060B", deepInk: "#ECF0F8" } },
    ],
  },
  float: {
    name: "Float",
    style: "Playful 3D: candy-coloured shapes floating around, cards that flip and pop.",
    bestFor: "Ice cream, dessert and candy shops, party rentals, kids' play centres",
    tags: ["ice cream", "dessert", "candy", "gelato", "donut", "cupcake", "party", "bounce", "play cent", "trampoline", "toy"],
    display: F.fredoka, body: F.outfit,
    v: { header: "float", hero: "mesh", intro: "marquee", services: "flip", reviews: "float", about: "photo", highlights: "chips", gallery: "ring", faq: "accordion", contact: "card", cta: "card" },
    order: ["intro", "services", "gallery", "reviews", "about", "highlights", "faq", "contact", "cta"],
    radius: 30, btn: "pill", head: { weight: 600, tracking: "-.02em", scale: 1.05 }, shadow: "soft", texture: "aurora", eyebrow: "pill", edge: "none", motion: true,
    palettes: [
      { id: "a", name: "Bubblegum", vars: light("#FFF4FA", "#FFFFFF", "#3A0F2B", "#8A6079", "#FF4FA3", "#3A0F2B") },
      { id: "b", name: "Sherbet", vars: light("#FFF7EC", "#FFFFFF", "#3A1D05", "#8A6E52", "#FF8A1F", "#3A1D05") },
      { id: "c", name: "Blue raspberry", vars: light("#F0F7FF", "#FFFFFF", "#0B2045", "#5E6F8C", "#2D7BFF", "#0B2045") },
    ],
  },
} satisfies Record<string, Recipe>;

export type PresetId = keyof typeof RECIPES;
export const PRESET_IDS = Object.keys(RECIPES) as PresetId[];
export const isPreset = (v: unknown): v is PresetId => typeof v === "string" && v in RECIPES;
