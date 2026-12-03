import { competitorsIn } from "./parse";
import { domainOf, sameBusiness } from "./names";
import type { Business, EngineId, Prompt, ScanReport, ScoredAnswer } from "./types";

// How much each engine counts toward the overall score (renormalised over the
// engines that actually ran). Google's AI and ChatGPT reach the most people.
export const ENGINE_WEIGHT: Record<EngineId, number> = {
  chatgpt: 0.26,
  google_aio: 0.22,
  google_ai_mode: 0.12,
  gemini: 0.14,
  perplexity: 0.11,
  claude: 0.08,
  grok: 0.07,
};

/** Credit for being named, by position. Named first beats named fifth. */
export function positionCredit(named: boolean, position: number | null): number {
  if (!named) return 0;
  if (position === null) return 0.5;   // mentioned in passing, not recommended in a list
  if (position === 1) return 1;
  if (position === 2) return 0.85;
  if (position === 3) return 0.7;
  if (position <= 5) return 0.55;
  return 0.4;
}

export function buildReport(business: Business, prompts: Prompt[], answers: ScoredAnswer[]): ScanReport {
  const usable = answers.filter((a) => !a.error && !a.noAnswer);
  const engines = [...new Set(usable.map((a) => a.engine))];

  // Per engine: demand-weighted average credit across prompts (runs averaged per prompt).
  const engineScores: Partial<Record<EngineId, number>> = {};
  for (const engine of engines) {
    let sum = 0;
    let weights = 0;
    prompts.forEach((p, i) => {
      const runs = usable.filter((a) => a.engine === engine && a.promptIndex === i);
      if (!runs.length) return;
      const credit = runs.reduce((s, a) => s + positionCredit(a.targetNamed, a.targetPosition), 0) / runs.length;
      sum += credit * p.weight;
      weights += p.weight;
    });
    if (weights > 0) engineScores[engine] = Math.round((sum / weights) * 100);
  }

  const totalWeight = engines.reduce((s, e) => s + ENGINE_WEIGHT[e], 0);
  const score = totalWeight
    ? Math.round(engines.reduce((s, e) => s + (engineScores[e] ?? 0) * ENGINE_WEIGHT[e], 0) / totalWeight)
    : 0;

  const promptRows = prompts.map((p, i) => {
    const byEngine: ScanReport["prompts"][number]["byEngine"] = {};
    for (const engine of engines) {
      const runs = usable.filter((a) => a.engine === engine && a.promptIndex === i);
      if (!runs.length) continue;
      const positions = runs.filter((a) => a.targetNamed && a.targetPosition).map((a) => a.targetPosition!);
      byEngine[engine] = {
        named: runs.filter((a) => a.targetNamed).length,
        runs: runs.length,
        bestPosition: positions.length ? Math.min(...positions) : null,
      };
    }
    return { text: p.text, intent: p.intent, byEngine };
  });

  // Competitors: how many answers name each one.
  const tally: { name: string; mentions: number }[] = [];
  for (const a of usable) {
    for (const name of competitorsIn(a, business)) {
      const hit = tally.find((t) => sameBusiness(t.name, name));
      if (hit) hit.mentions++;
      else tally.push({ name, mentions: 1 });
    }
  }
  const competitors = tally
    .sort((a, b) => b.mentions - a.mentions)
    .slice(0, 12)
    .map((c) => ({ ...c, share: usable.length ? c.mentions / usable.length : 0 }));

  // Sources the engines cited, and how often those answers named the business.
  const src = new Map<string, { citations: number; mentionsTarget: number }>();
  for (const a of usable) {
    const seen = new Set<string>();
    for (const c of a.citations) {
      const d = c.domain || domainOf(c.url);
      if (seen.has(d)) continue;
      seen.add(d);
      const row = src.get(d) ?? { citations: 0, mentionsTarget: 0 };
      row.citations++;
      if (a.targetNamed) row.mentionsTarget++;
      src.set(d, row);
    }
  }
  const sources = [...src.entries()]
    .map(([domain, v]) => ({ domain, ...v }))
    .sort((a, b) => b.citations - a.citations)
    .slice(0, 15);

  return {
    score,
    engineScores,
    namedCount: usable.filter((a) => a.targetNamed).length,
    answeredCount: usable.length,
    prompts: promptRows,
    competitors,
    sources,
  };
}
