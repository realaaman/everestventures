import { PRESET_IDS, RECIPES, isPreset } from "./presets";
import type { TemplateId } from "./types";

// Each design has its own type system and three hand-tuned palettes.
// Variables: bg, surface, ink, muted, line, accent, accentInk (text on accent), deep (dark band), deepInk.
export type Palette = { id: string; name: string; vars: Record<"bg" | "surface" | "ink" | "muted" | "line" | "accent" | "accentInk" | "deep" | "deepInk", string> };

const CLASSIC: Record<"atelier" | "clarity" | "forge" | "hearth", { name: string; style: string; bestFor: string; palettes: Palette[] }> = {
  atelier: {
    name: "Atelier",
    style: "Editorial luxury: big serif type, generous space, magazine rhythm.",
    bestFor: "Salons, spas, restaurants, boutiques, studios",
    palettes: [
      { id: "a", name: "Ivory", vars: { bg: "#F6F1EA", surface: "#FFFDF9", ink: "#1D1A16", muted: "#6E665C", line: "rgba(29,26,22,.12)", accent: "#9C5B3B", accentInk: "#FFFFFF", deep: "#1D1A16", deepInk: "#F6F1EA" } },
      { id: "b", name: "Sage", vars: { bg: "#EEF0E8", surface: "#FAFBF6", ink: "#1E2620", muted: "#5F6B61", line: "rgba(30,38,32,.13)", accent: "#4F6B52", accentInk: "#FFFFFF", deep: "#223026", deepInk: "#EEF0E8" } },
      { id: "c", name: "Noir", vars: { bg: "#121110", surface: "#1B1A18", ink: "#F3EEE6", muted: "#A39B90", line: "rgba(243,238,230,.14)", accent: "#D4AF7A", accentInk: "#121110", deep: "#0A0909", deepInk: "#F3EEE6" } },
    ],
  },
  clarity: {
    name: "Clarity",
    style: "Modern and trustworthy: crisp sans, soft cards, calm color.",
    bestFor: "Dentists, clinics, lawyers, accountants, agencies",
    palettes: [
      { id: "a", name: "Ocean", vars: { bg: "#F5F8FC", surface: "#FFFFFF", ink: "#0E1B2C", muted: "#5A6B80", line: "rgba(14,27,44,.10)", accent: "#1F5EFF", accentInk: "#FFFFFF", deep: "#0B1E3F", deepInk: "#EAF1FF" } },
      { id: "b", name: "Mint", vars: { bg: "#F3FAF8", surface: "#FFFFFF", ink: "#0D2622", muted: "#55706B", line: "rgba(13,38,34,.10)", accent: "#0E9F7E", accentInk: "#FFFFFF", deep: "#0B3A33", deepInk: "#E4F7F2" } },
      { id: "c", name: "Plum", vars: { bg: "#F8F5FB", surface: "#FFFFFF", ink: "#1E1430", muted: "#6B6080", line: "rgba(30,20,48,.10)", accent: "#6D3FD8", accentInk: "#FFFFFF", deep: "#25154A", deepInk: "#F0E9FF" } },
    ],
  },
  forge: {
    name: "Forge",
    style: "Bold and direct: heavy display type, high contrast, call-first.",
    bestFor: "Plumbers, electricians, roofers, auto repair, movers",
    palettes: [
      { id: "a", name: "Safety", vars: { bg: "#F4F2EE", surface: "#FFFFFF", ink: "#111111", muted: "#5C5A55", line: "rgba(17,17,17,.14)", accent: "#FF5A1F", accentInk: "#FFFFFF", deep: "#141414", deepInk: "#F4F2EE" } },
      { id: "b", name: "Volt", vars: { bg: "#F5F5F0", surface: "#FFFFFF", ink: "#0F0F0F", muted: "#57574F", line: "rgba(15,15,15,.14)", accent: "#FFD400", accentInk: "#0F0F0F", deep: "#0F0F0F", deepInk: "#FFD400" } },
      { id: "c", name: "Blueprint", vars: { bg: "#EEF2F7", surface: "#FFFFFF", ink: "#0A1628", muted: "#4F5D70", line: "rgba(10,22,40,.14)", accent: "#0057FF", accentInk: "#FFFFFF", deep: "#0A1628", deepInk: "#EEF2F7" } },
    ],
  },
  hearth: {
    name: "Hearth",
    style: "Warm and friendly: soft serif, rounded shapes, neighborly feel.",
    bestFor: "Cafés, bakeries, pet care, family businesses, florists",
    palettes: [
      { id: "a", name: "Terracotta", vars: { bg: "#FBF4EC", surface: "#FFFFFF", ink: "#2A1D15", muted: "#7A6456", line: "rgba(42,29,21,.12)", accent: "#C8553D", accentInk: "#FFFFFF", deep: "#3A2418", deepInk: "#FBF4EC" } },
      { id: "b", name: "Berry", vars: { bg: "#FCF3F5", surface: "#FFFFFF", ink: "#2B1420", muted: "#7D5F6C", line: "rgba(43,20,32,.12)", accent: "#B23A6B", accentInk: "#FFFFFF", deep: "#3B1729", deepInk: "#FCF3F5" } },
      { id: "c", name: "Forest", vars: { bg: "#F3F5EE", surface: "#FFFFFF", ink: "#17231A", muted: "#5D6B5F", line: "rgba(23,35,26,.12)", accent: "#2F6B3F", accentInk: "#FFFFFF", deep: "#1C3322", deepInk: "#F3F5EE" } },
    ],
  },
};

export type TemplateInfo = { name: string; style: string; bestFor: string; palettes: Palette[]; tags: string[] };

const CLASSIC_TAGS: Record<keyof typeof CLASSIC, string[]> = {
  atelier: ["salon", "spa", "restaurant", "boutique", "studio"],
  clarity: ["dent", "clinic", "law", "account", "agency"],
  forge: ["plumb", "electric", "roof", "auto", "mover"],
  hearth: ["cafe", "bakery", "pet", "family", "florist"],
};

/** Every design: the four originals plus the library (presets.ts). */
export const TEMPLATES = {
  ...Object.fromEntries(Object.entries(CLASSIC).map(([id, t]) => [id, { ...t, tags: CLASSIC_TAGS[id as keyof typeof CLASSIC] }])),
  ...Object.fromEntries(PRESET_IDS.map((id) => [id, { name: RECIPES[id].name, style: RECIPES[id].style, bestFor: RECIPES[id].bestFor, palettes: RECIPES[id].palettes, tags: RECIPES[id].tags }])),
} as Record<TemplateId, TemplateInfo>;

export const TEMPLATE_IDS = Object.keys(TEMPLATES) as TemplateId[];
export { isPreset };
export const isTemplate = (v: unknown): v is TemplateId => typeof v === "string" && v in TEMPLATES;

export function paletteOf(t: TemplateId, id: string): Palette {
  return TEMPLATES[t].palettes.find((p) => p.id === id) ?? TEMPLATES[t].palettes[0];
}

/** A sensible first design for the business's category. */
export function suggestTemplate(category: string): TemplateId {
  const c = category.toLowerCase();
  // The library first: the design whose tags match the category best.
  const hit = PRESET_IDS.find((id) => RECIPES[id].tags.some((t) => c.includes(t)));
  if (hit) return hit;
  if (/(plumb|electric|roof|hvac|heating|cool|mechanic|auto|repair|mover|moving|contractor|construct|locksmith|pest|landscap|clean|paint|garage|towing|tire)/.test(c)) return "forge";
  if (/(dent|clinic|doctor|medical|physio|therap|chiro|law|attorney|account|tax|insur|vet|optom|pharm|orthodont|dermat|consult|real estate|financ)/.test(c)) return "clarity";
  if (/(cafe|café|coffee|bake|bakery|pet|groom|florist|flower|daycare|child|kid|ice cream|dessert|tea|deli|pizza)/.test(c)) return "hearth";
  return "atelier";
}

/** The gallery's industry filter. A design can sit in more than one group. */
export const DESIGN_GROUPS: { id: string; name: string; ids: TemplateId[] }[] = [
  { id: "3d", name: "3D & animated", ids: ["orbit", "prism", "depth", "nova", "glide", "float"] },
  { id: "health", name: "Health & care", ids: ["lumen", "vita", "serene", "clarity", "prism"] },
  { id: "food", name: "Food & drink", ids: ["ember", "crumb", "taproom", "hearth", "float"] },
  { id: "beauty", name: "Beauty & style", ids: ["petal", "luxe", "noir", "serene", "atelier", "prism"] },
  { id: "trades", name: "Trades & home", ids: ["torque", "brick", "spark", "fresh", "forge", "depth", "glide"] },
  { id: "pro", name: "Professional", ids: ["counsel", "ledger", "atrium", "haven", "clarity", "orbit"] },
  { id: "active", name: "Fitness & outdoors", ids: ["pulse", "tide", "nova"] },
  { id: "family", name: "Family & pets", ids: ["paws", "sprout", "hearth", "float"] },
];
