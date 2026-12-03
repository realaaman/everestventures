import { enginesForScan } from "./engines";
import { nameMatcher } from "./names";
import { looksLikeClarification, parseAnswer } from "./parse";
import { buildPrompts } from "./prompts";
import { buildReport } from "./score";
import type { Business, EngineId, Prompt, ScanReport, ScoredAnswer } from "./types";

export type ScanPlan = { prompts: Prompt[]; engines: EngineId[]; runs: number; sample: boolean; total: number };

export function planScan(business: Business, opts: { runs?: number; maxPrompts?: number; prompts?: Prompt[]; engines?: string[] } = {}): ScanPlan {
  const all = enginesForScan();
  const sample = all.sample;
  // The owner can pick which AIs a business is checked on (sample mode shows them all).
  const chosen = !sample && opts.engines?.length ? all.engines.filter((e) => opts.engines!.includes(e.id)) : [];
  const engines = chosen.length ? chosen : all.engines;
  const prompts = opts.prompts?.length ? opts.prompts.slice(0, opts.maxPrompts ?? 10) : buildPrompts(business, opts.maxPrompts ?? 10);
  const runs = opts.runs ?? 2;
  return { prompts, engines: engines.map((e) => e.id), runs, sample, total: prompts.length * engines.length * runs };
}

/** Run async jobs with at most `limit` in flight. */
async function pool<T>(jobs: (() => Promise<T>)[], limit: number): Promise<T[]> {
  const out: T[] = new Array(jobs.length);
  let next = 0;
  const worker = async () => {
    while (next < jobs.length) {
      const i = next++;
      out[i] = await jobs[i]();
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, jobs.length) }, worker));
  return out;
}

// At most this many requests in flight per engine (per server process), so a
// new API account's rate limits aren't hit all at once.
const PER_ENGINE = 8;
const inFlight = new Map<EngineId, number>();
const waiting = new Map<EngineId, (() => void)[]>();
async function acquire(id: EngineId) {
  if ((inFlight.get(id) ?? 0) >= (id === "google_aio" || id === "google_ai_mode" ? 4 : PER_ENGINE)) {
    await new Promise<void>((r) => waiting.set(id, [...(waiting.get(id) ?? []), r]));
  }
  inFlight.set(id, (inFlight.get(id) ?? 0) + 1);
}
function release(id: EngineId) {
  inFlight.set(id, (inFlight.get(id) ?? 1) - 1);
  const next = waiting.get(id)?.shift();
  next?.();
}

/** Ask one engine one prompt (one run), and read the answer. Never throws. */
export async function askOne(business: Business, engineId: EngineId, prompt: Prompt, promptIndex: number, run: number): Promise<ScoredAnswer> {
  const { engines } = enginesForScan();
  const engine = engines.find((e) => e.id === engineId)!;
  const matcher = nameMatcher(business.name, { city: business.city, website: business.website });
  try {
    await acquire(engineId);
    let raw;
    try {
      raw = await engine.ask(prompt.text, business);
    } finally {
      release(engineId);
    }
    const parsed = parseAnswer(raw, business, matcher);
    // "Which kind of dentist do you need?" isn't a recommendation either way: don't score it.
    if (!parsed.targetNamed && !parsed.businesses.length && looksLikeClarification(raw.text)) raw = { ...raw, noAnswer: true };
    return { ...raw, ...parsed, promptIndex, run };
  } catch (e) {
    return {
      engine: engineId,
      model: "",
      text: "",
      citations: [],
      latencyMs: 0,
      targetNamed: false,
      targetPosition: null,
      businesses: [],
      promptIndex,
      run,
      error: e instanceof Error ? e.message.slice(0, 300) : String(e),
    };
  }
}

/**
 * Whole scan in one process (used when no job queue is configured, and by the
 * local CLI). The Inngest job runs the same `askOne` calls as durable steps.
 */
export async function runScan(
  business: Business,
  plan: ScanPlan,
  onAnswer?: (a: ScoredAnswer) => Promise<void> | void,
  concurrency = 12,
): Promise<{ answers: ScoredAnswer[]; report: ScanReport }> {
  const jobs: (() => Promise<ScoredAnswer>)[] = [];
  plan.prompts.forEach((p, i) => {
    for (const engine of plan.engines) {
      for (let run = 0; run < plan.runs; run++) {
        jobs.push(async () => {
          const a = await askOne(business, engine, p, i, run);
          await onAnswer?.(a);
          return a;
        });
      }
    }
  });
  const answers = await pool(jobs, concurrency);
  return { answers, report: buildReport(business, plan.prompts, answers) };
}
