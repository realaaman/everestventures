import type { EngineId } from "../types";
import { claudeEngine } from "./claude";
import { geminiEngine } from "./gemini";
import { googleAiModeEngine } from "./google-ai-mode";
import { grokEngine } from "./grok";
import { googleAioEngine } from "./google-aio";
import { openaiEngine } from "./openai";
import { perplexityEngine } from "./perplexity";
import { sampleEngine } from "./sample";
import type { Engine } from "./types";

export type { Engine } from "./types";

const REAL: Engine[] = [openaiEngine, googleAioEngine, googleAiModeEngine, geminiEngine, perplexityEngine, claudeEngine, grokEngine];

/**
 * Engines to use for a scan. Real engines whose keys are set; if NONE are set
 * (development / before launch), every engine is replaced by a labelled
 * sample engine. We never mix sample and real answers in one score.
 * SCAN_SAMPLE_MODE=1 forces samples.
 */
export function enginesForScan(): { engines: Engine[]; sample: boolean } {
  const real = REAL.filter((e) => e.available());
  if (real.length && process.env.SCAN_SAMPLE_MODE !== "1") return { engines: real, sample: false };
  const ids: EngineId[] = ["chatgpt", "google_aio", "google_ai_mode", "gemini", "perplexity", "claude", "grok"];
  return { engines: ids.map(sampleEngine), sample: true };
}
