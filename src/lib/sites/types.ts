// A business's review-built website: what's on it and how it looks.

import type { PresetId, Variants } from "./presets";

export type TemplateId = "atelier" | "clarity" | "forge" | "hearth" | PresetId;

export type ReviewPick = {
  author?: string;   // as Google shows it
  rating: number;
  quote: string;     // verbatim excerpt of the review (checked in code)
};

/** An extra page the SEO automation writes for a question customers ask AI. */
export type TopicPage = {
  slug: string;
  title: string;          // the question, e.g. "Who does emergency dental care in Austin?"
  answer: string;         // short direct answer (what AI quotes)
  sections: { heading: string; body: string }[];
  faqs: { q: string; a: string }[];
  prompt: string;         // the customer prompt it targets
  createdAt: string;
  updatedAt?: string;
};

/** Blocks of the home page a client can reorder, hide and retitle in the studio. */
export type SectionId = "intro" | "highlights" | "about" | "services" | "gallery" | "reviews" | "faq" | "contact" | "cta";

/** A built-in section, or a block the client added ("b:<id>"). */
export type BlockKey = SectionId | `b:${string}`;

export type SectionLook = {
  bg?: "default" | "soft" | "accent" | "dark";
  space?: "compact" | "normal" | "roomy";
};

export type SiteLayout = {
  order?: BlockKey[];
  hidden?: BlockKey[];
  titles?: Partial<Record<SectionId, string>>;
  looks?: Partial<Record<BlockKey, SectionLook>>;
};

export type FontPair = "classic" | "modern" | "bold" | "friendly";

export type SiteStyle = {
  accent?: string;                       // #rrggbb, overrides the palette's accent
  font?: FontPair;                       // overrides the design's fonts
  buttons?: "pill" | "rounded" | "square";
  /** Per-section layout picks for the library designs (overrides the design's own). */
  variants?: Partial<Variants>;
};

/** Photos the client uploaded (public URLs in our storage). */
export type SiteMedia = {
  logo?: string;
  hero?: string;
  gallery?: string[];
};

/** Sections a client adds from the library. Text is theirs; nothing here is a review. */
export type CustomBlock =
  | { id: string; type: "text"; title: string; body: string }
  | { id: string; type: "imageText"; title: string; body: string; image?: string; flip?: boolean }
  | { id: string; type: "gallery"; title: string; images: string[] }
  | { id: string; type: "video"; title: string; url: string }
  | { id: string; type: "banner"; title: string; body: string; button: string; link?: string }
  | { id: string; type: "list"; title: string; items: { name: string; detail: string; price: string }[] }
  | { id: string; type: "steps"; title: string; items: { name: string; detail: string }[] };

export type SiteContent = {
  name: string;
  category: string;
  tagline: string;          // 3–6 words, shown small above the headline
  headline: string;
  subheadline: string;
  about: string[];          // short paragraphs
  highlights: { title: string; body: string }[]; // why customers choose them (grounded in reviews)
  services: { name: string; description: string }[];
  faqs: { q: string; a: string }[];
  areas: string[];          // neighborhoods / city they serve (only known places)
  cta: string;              // primary button label
  seo: { title: string; description: string };
  reviews: ReviewPick[];
  // Facts (refreshed from Google by the automation).
  phone?: string;
  address?: string;
  city: string;
  region?: string;
  country: string;
  lat?: number;
  lng?: number;
  hours?: string[];
  rating?: number;
  reviewCount?: number;
  website?: string;         // their existing site, if any
  placeId?: string;
  showPhotos: boolean;
  photoCount?: number;
  photoCredits?: string[];  // Google photo authors (attribution)
  pages: TopicPage[];
  /** Customer questions waiting for an answer page (the autopilot's backlog). */
  topicQueue?: string[];
  layout?: SiteLayout;
  style?: SiteStyle;
  media?: SiteMedia;
  blocks?: CustomBlock[];
  generatedBy: "ai" | "basic";
  generatedAt: string;
};

export type SiteRow = {
  id: string;
  location_id: string;
  org_id: string;
  slug: string;
  template: TemplateId;
  palette: string;
  content: SiteContent;
  published: boolean;
  published_at: string | null;
  custom_domain: string | null;
  domain_status: string | null;
  automation: AutomationRun[];
  automated_at: string | null;
  tracked_at: string | null;
  synced_at: string | null;
  faq_at: string | null;
  updated_at: string;
  plan?: string;        // the location's plan (joined on public reads)
};

export type AutomationRun = {
  at: string;
  actions: string[];   // human-readable, e.g. "Added page: Best dentist in South Congress"
};
