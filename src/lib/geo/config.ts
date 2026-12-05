import type { EngineId } from "@/lib/scan/types";
import type { EngineChoice } from "./types";

// Limits and options for the GEO Rank Tracker. Free limits are read from the
// environment so they can change without a deploy; paid accounts get the larger
// sample. Nothing here changes plans or prices.

const num = (v: string | undefined, d: number, min: number, max: number) => {
  const n = Number(v);
  return Number.isFinite(n) && v !== undefined && v !== "" ? Math.min(max, Math.max(min, Math.round(n))) : d;
};

export const GEO_LIMITS = {
  free: {
    perDay: num(process.env.GEO_FREE_PER_DAY, 3, 0, 50),
    prompts: num(process.env.GEO_FREE_PROMPTS, 3, 1, 10),
    engines: 1,
    runs: num(process.env.GEO_FREE_RUNS, 3, 1, 10),
    variations: num(process.env.GEO_FREE_VARIATIONS, 2, 0, 5),
  },
  paid: {
    prompts: num(process.env.GEO_PAID_PROMPTS, 10, 1, 25),
    engines: 6,
    runs: num(process.env.GEO_PAID_RUNS, 5, 1, 10),
    variations: num(process.env.GEO_PAID_VARIATIONS, 3, 0, 5),
  },
  /** Re-use a finished analysis with the same settings from the last N hours. */
  cacheHours: num(process.env.GEO_CACHE_HOURS, 24, 0, 168),
};

export const ENGINE_OPTIONS: { id: EngineChoice; label: string; via: string }[] = [
  { id: "chatgpt", label: "ChatGPT", via: "OpenAI API with web search, located in the target country" },
  { id: "google_aio", label: "Google AI Overviews", via: "Live Google mobile results via DataForSEO" },
  { id: "google_ai_mode", label: "Google AI Mode", via: "Live Google AI Mode results via DataForSEO" },
  { id: "gemini", label: "Gemini", via: "Gemini API grounded with Google Search" },
  { id: "perplexity", label: "Perplexity", via: "Perplexity API with live web search" },
  { id: "claude", label: "Claude", via: "Claude API with web search" },
  { id: "copilot", label: "Microsoft Copilot", via: "No integration available yet" },
];

export const LANGUAGES: { name: string; code: string }[] = [
  { name: "English", code: "en" },
  { name: "Spanish", code: "es" },
  { name: "French", code: "fr" },
  { name: "German", code: "de" },
  { name: "Italian", code: "it" },
  { name: "Portuguese", code: "pt" },
  { name: "Dutch", code: "nl" },
];

export const COUNTRY_CODES: Record<string, string> = {
  "United States": "US", Canada: "CA", "United Kingdom": "GB", Ireland: "IE", Australia: "AU", "New Zealand": "NZ", Germany: "DE", France: "FR", Spain: "ES",
  Italy: "IT", Netherlands: "NL", Belgium: "BE", Sweden: "SE", Denmark: "DK", Norway: "NO", Switzerland: "CH", Austria: "AT", Portugal: "PT", Poland: "PL",
  India: "IN", Singapore: "SG", "United Arab Emirates": "AE", "South Africa": "ZA",
};

export const GOALS = [
  { id: "mention", label: "Get mentioned by AI" },
  { id: "recommend", label: "Get recommended by AI" },
  { id: "cite", label: "Get cited as a source" },
  { id: "all", label: "Improve all three" },
] as const;

export const isEngine = (e: string): e is EngineId => ["chatgpt", "google_aio", "google_ai_mode", "gemini", "perplexity", "claude"].includes(e);
