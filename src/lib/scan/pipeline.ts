import { enginesForScan } from "./engines";
import { nameMatcher } from "./names";
import { parseAnswer } from "./parse";
import { buildPrompts } from "./prompts";
import { buildReport } from "./score";
import type { Business, EngineId, Prompt, ScanReport, ScoredAnswer } from "./types";

export type ScanPlan = { prompts: Prompt[]; engines: EngineId[]; runs: number; sample: boolean; total: number };

export function planScan(business: Business, opts: { runs?: number; maxPrompts?: number } = {}): ScanPlan {
  const { engines, sample } = enginesForScan();
  const prompts = buildPrompts(business, opts.maxPrompts ?? 10);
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

/** Ask one engine one prompt (one run), and read the answer. Never throws. */
export async function askOne(business: Business, engineId: EngineId, prompt: Prompt, promptIndex: number, run: number): Promise<ScoredAnswer> {
  const { engines } = enginesForScan();
  const engine = engines.find((e) => e.id === engineId)!;
  const matcher = nameMatcher(business.name, { city: business.city, website: business.website });
  try {
    const raw = await engine.ask(prompt.text, business);
    return { ...raw, ...parseAnswer(raw, business, matcher), promptIndex, run };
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
