import "server-only";
import { structured } from "@/lib/sites/ai";

// Scans run on the cheapest Claude by default (they're mostly given away free).
// CLAUDE_SCAN_MODEL overrides it. If a call on the cheap model fails for any
// reason, it is retried once on the full model, so a scan never breaks.
export const SCAN_MODEL = process.env.CLAUDE_SCAN_MODEL || "claude-haiku-5-5";
export const FULL_MODEL = process.env.CLAUDE_MODEL || "claude-opus-5-5";

// Haiku takes the basic web search tool; the newer one is for Sonnet/Opus and up.
export const webSearchType = (model: string) => (/haiku/i.test(model) ? ("web_search_20250305" as const) : ("web_search_20260209" as const));
// Haiku has no server-side fallback.
export const canFallBack = (model: string) => !/haiku/i.test(model);

export async function withScanModel<T>(what: string, run: (model: string) => Promise<T>): Promise<T> {
  if (SCAN_MODEL === FULL_MODEL) return run(FULL_MODEL);
  try {
    return await run(SCAN_MODEL);
  } catch (e) {
    console.error(`${what} failed on ${SCAN_MODEL}, retrying on ${FULL_MODEL}:`, e instanceof Error ? e.message : e);
    return run(FULL_MODEL);
  }
}

export const scanStructured = <T>(system: string, user: string, schema: Record<string, unknown>, effort: "low" | "medium" | "high" = "medium") =>
  withScanModel("scan step", (model) => structured<T>(system, user, schema, effort, model));
