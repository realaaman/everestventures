import type { EngineId } from "../types";
import { geminiEngine } from "./gemini";
import { googleAioEngine } from "./google-aio";
import { openaiEngine } from "./openai";
import { perplexityEngine } from "./perplexity";
import { sampleEngine } from "./sample";
import type { Engine } from "./types";

export type { Engine } from "./types";

const REAL: Engine[] = [openaiEngine, geminiEngine, perplexityEngine, googleAioEngine];

/**
 * Engines to use for a scan. Real engines whose keys are set; if NONE are set
 * (development / before launch), every engine is replaced by a labelled
 * sample engine. We never mix sample and real answers in one score.
 * SCAN_SAMPLE_MODE=1 forces samples.
 */
export function enginesForScan(): { engines: Engine[]; sample: boolean } {
  const real = REAL.filter((e) => e.available());
  if (real.length && process.env.SCAN_SAMPLE_MODE !== "1") return { engines: real, sample: false };
  const ids: EngineId[] = ["chatgpt", "gemini", "perplexity", "google_aio"];
  return { engines: ids.map(sampleEngine), sample: true };
}
