export type EngineId = "chatgpt" | "gemini" | "perplexity" | "google_aio" | "google_ai_mode" | "claude" | "grok";

export const ENGINE_LABELS: Record<EngineId, string> = {
  chatgpt: "ChatGPT",
  gemini: "Gemini",
  perplexity: "Perplexity",
  google_aio: "Google AI Overviews",
  google_ai_mode: "Google AI Mode",
  claude: "Claude",
  grok: "Grok",
};

/** Short names for tight spaces (table headers, phone grid). */
export const ENGINE_SHORT: Record<EngineId, string> = {
  chatgpt: "ChatGPT",
  google_aio: "AI Overviews",
  google_ai_mode: "AI Mode",
  gemini: "Gemini",
  perplexity: "Perplexity",
  claude: "Claude",
  grok: "Grok",
};

/** What we know about the business being scanned. */
export type Business = {
  placeId?: string;
  name: string;
  category: string;          // human label, e.g. "Dentist"
  description?: string;      // what they do, in the owner's words (drives the questions we ask AI)
  audience?: string;         // who their customers are, in the owner's words
  reach?: "local" | "online"; // confirmed by the owner: customers in one area, or online anywhere
  market?: string;           // online businesses: where their customers are, e.g. "Worldwide", "United States"
  language?: string;         // answer language when not English, e.g. "Spanish" (GEO Rank Tracker)
  languageCode?: string;     // ISO 639-1 for Google results, e.g. "es"
  searchCountry?: string;    // country name for Google results when there are no coordinates, e.g. "Germany"
  confirmed?: boolean;       // the owner checked these facts before any question was written
  research?: PromptResearch; // how this scan's questions were found
  competitors?: Rival[];     // competitors the owner chose to track (AI-found and their own)
  address?: string;
  neighborhood?: string;
  city: string;
  region?: string;           // state, e.g. "TX"
  country: string;           // ISO-2, e.g. "US"
  lat?: number;
  lng?: number;
  phone?: string;
  website?: string;
  rating?: number;
  reviewCount?: number;
  hours?: string[];
  reviews?: { rating: number; text: string; author?: string }[];
  services?: string[];       // from the website / Google
  site?: {                   // what we found reading their website
    origin: string;
    pagesRead: number;
    pages?: string[];        // paths we read
    blockedBots: string[];
    schemaTypes: string[];
    checks?: SiteCheck[];    // full audit (scans from M2 on)
    error?: string;
  };
};

/** A competitor the owner tracks. */
export type Rival = { name: string; website?: string; why?: string; source: "ai" | "you" };

/** Live web research into how real customers ask about this business, done before the scan. */
export type PromptResearch = {
  status: "pending" | "done" | "skipped";
  by?: string[];                                   // which AIs researched (e.g. ["Claude", "Perplexity"])
  summary?: string;                                // what customers care about, in two or three sentences
  sources?: { url: string; title?: string }[];     // threads, forums and pages the questions came from
  basis?: string[];                                // per question (same order as the prompts): where it came from
  topics?: string[];                               // per question: the topic it belongs to
  ms?: number;
};

export type CheckId =
  | "https" | "ai-crawlers" | "sitemap" | "llms-txt" | "js-only" | "speed"
  | "titles" | "descriptions" | "h1" | "thin" | "viewport" | "alt-text" | "og"
  | "schema-local" | "schema-complete" | "faq" | "nap" | "phone-visible" | "service-pages"
  | "reviews-on-site" | "about" | "contact" | "areas" | "markets";

export type SiteCheck = {
  id: CheckId;
  ok: boolean;
  title: string;             // what we checked, phrased as the good state
  detail: string;            // what we found
  weight: number;            // 1–10: how much it matters for AI visibility
  pages?: string[];          // affected pages (paths)
};

export type Prompt = {
  text: string;
  intent: string;            // 'best', 'near', 'urgent', 'price', 'service', 'trust', 'family'
  weight: number;            // relative customer demand (higher = more searched)
};

export type Citation = { url: string; title?: string; domain: string };

/** One engine's raw answer to one prompt. */
export type RawAnswer = {
  engine: EngineId;
  model: string;
  text: string;
  citations: Citation[];
  noAnswer?: boolean;        // e.g. Google showed no AI Overview for this search
  latencyMs: number;
  sample?: boolean;          // produced by the sample engine, not a real AI
};

/** What we extracted from an answer. */
export type ParsedAnswer = {
  targetNamed: boolean;
  targetPosition: number | null;   // 1 = recommended first; null = mentioned but not ranked
  businesses: string[];            // every business named, in order
};

export type ScoredAnswer = RawAnswer & ParsedAnswer & { promptIndex: number; run: number; error?: string };

export type ScanReport = {
  score: number;                              // 0–100
  engineScores: Partial<Record<EngineId, number>>;
  namedCount: number;                         // answers naming the business
  answeredCount: number;                      // answers that could be scored
  prompts: {
    text: string;
    intent: string;
    byEngine: Partial<Record<EngineId, { named: number; runs: number; bestPosition: number | null }>>;
  }[];
  competitors: { name: string; mentions: number; share: number }[];
  sources: { domain: string; citations: number; mentionsTarget: number }[];
  fixes?: import("./fixes").Fix[];            // added when the scan finishes
};
