export type EngineId = "chatgpt" | "gemini" | "perplexity" | "google_aio";

export const ENGINE_LABELS: Record<EngineId, string> = {
  chatgpt: "ChatGPT",
  gemini: "Gemini",
  perplexity: "Perplexity",
  google_aio: "Google AI Overviews",
};

/** What we know about the business being scanned. */
export type Business = {
  placeId?: string;
  name: string;
  category: string;          // human label, e.g. "Dentist"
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
    blockedBots: string[];
    schemaTypes: string[];
    error?: string;
  };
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
