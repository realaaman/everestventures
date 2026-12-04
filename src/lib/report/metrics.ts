import type { CitationSource, EngineKey, Intent, PromptResult, Report, ReportPrompt, Sentiment, SourceKind } from "./types";

// Methodology vb-1. Every rate is over *valid* responses (failed calls excluded):
//   mention rate        = responses naming the brand / valid responses
//   recommendation rate = responses explicitly suggesting the brand / valid responses
//   direct citation rate= responses citing the brand's domain / valid responses
//   share of voice      = brand mentions / all mentions of the tracked brand set
//   visibility score    = 100 × (0.45 mention + 0.35 recommendation + 0.20 citation)
// The score is Visibloom's own summary, not a metric any AI provider uses.

export const METHODOLOGY = {
  id: "vb-1",
  weights: { mention: 0.45, recommendation: 0.35, citation: 0.2 },
  notes: [
    "AI answers vary between runs; each question was asked more than once per platform.",
    "API measurements reflect each provider's model with web access, not necessarily the consumer app a customer uses.",
    "Rates are shares of valid answers; failed or unavailable answers are excluded and listed.",
  ],
};

export type Rates = { valid: number; mention: number; recommendation: number; citation: number; avgPosition: number | null; sentiment: Sentiment };

const valid = (r: PromptResult) => !r.failed;

export function rates(results: PromptResult[]): Rates {
  const v = results.filter(valid);
  const n = v.length || 1;
  const positions = v.map((r) => r.position).filter((p): p is number => p !== null && p > 0);
  const sentiment: Sentiment = { positive: 0, neutral: 0, negative: 0, mixed: 0 };
  for (const r of v) if (r.mentioned && r.sentiment) sentiment[r.sentiment]++;
  return {
    valid: v.length,
    mention: v.filter((r) => r.mentioned).length / n,
    recommendation: v.filter((r) => r.recommended).length / n,
    citation: v.filter((r) => r.cited).length / n,
    avgPosition: positions.length ? positions.reduce((a, b) => a + b, 0) / positions.length : null,
    sentiment,
  };
}

export const score = (r: Pick<Rates, "mention" | "recommendation" | "citation">) =>
  Math.round(100 * (METHODOLOGY.weights.mention * r.mention + METHODOLOGY.weights.recommendation * r.recommendation + METHODOLOGY.weights.citation * r.citation));

export const allResults = (prompts: ReportPrompt[]) => prompts.flatMap((p) => p.results);

/** 95% Wilson interval for an observed proportion: how sure a rate is, given the sample. */
export function wilson(successes: number, n: number) {
  if (!n) return { low: 0, high: 1 };
  const z = 1.96;
  const p = successes / n;
  const d = 1 + (z * z) / n;
  const c = p + (z * z) / (2 * n);
  const m = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  return { low: Math.max(0, (c - m) / d), high: Math.min(1, (c + m) / d) };
}

export function byEngine(report: Report) {
  return report.engines.map((e) => {
    const res = allResults(report.prompts).filter((r) => r.engine === e.id);
    const rr = rates(res);
    return { ...e, rates: rr, score: score(rr), failed: res.filter((r) => r.failed).length };
  });
}

export type CompetitorRow = { name: string; domain?: string; you: boolean; mentions: number; mentionRate: number; recommendationRate: number; citationRate: number; share: number };

/**
 * The brand and its competitors, ranked by how often AI names them on category
 * (non-branded) questions: asking about the brand by name would always favour it.
 */
export function leaderboard(report: Report): CompetitorRow[] {
  const v = allResults(report.prompts.filter((p) => !p.branded)).filter(valid);
  const n = v.length || 1;
  const rows: CompetitorRow[] = report.competitors.map((c) => {
    const named = v.filter((r) => r.competitors.includes(c.name));
    const cited = c.domain ? v.filter((r) => r.sources.some((u) => hostOf(u) === c.domain)).length : 0;
    // Competitors named in an answer are counted as suggested: answers list them as options.
    return { name: c.name, domain: c.domain, you: false, mentions: named.length, mentionRate: named.length / n, recommendationRate: named.length / n, citationRate: cited / n, share: 0 };
  });
  const me = rates(v);
  rows.push({ name: report.prospect.name, domain: report.prospect.domain, you: true, mentions: v.filter((r) => r.mentioned).length, mentionRate: me.mention, recommendationRate: me.recommendation, citationRate: me.citation, share: 0 });
  const total = rows.reduce((s, r) => s + r.mentions, 0) || 1;
  for (const r of rows) r.share = r.mentions / total;
  return rows.sort((a, b) => b.mentions - a.mentions);
}

export const hostOf = (u: string) => {
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return u;
  }
};

export function sourceStats(report: Report) {
  const v = allResults(report.prompts).filter(valid);
  const known = new Map(report.sources.map((s) => [s.url, s]));
  const byUrl = new Map<string, { source: CitationSource; count: number; withYou: number; competitors: Set<string> }>();
  for (const r of v) {
    for (const url of new Set(r.sources)) {
      const s = known.get(url) ?? { url, domain: hostOf(url), kind: "other" as SourceKind };
      const row = byUrl.get(url) ?? { source: s, count: 0, withYou: 0, competitors: new Set<string>() };
      row.count++;
      if (r.mentioned) row.withYou++;
      r.competitors.forEach((c) => row.competitors.add(c));
      byUrl.set(url, row);
    }
  }
  const urls = [...byUrl.values()].sort((a, b) => b.count - a.count);
  const domains = new Map<string, { domain: string; kind: SourceKind; count: number; withYou: number }>();
  for (const u of urls) {
    const d = domains.get(u.source.domain) ?? { domain: u.source.domain, kind: u.source.kind, count: 0, withYou: 0 };
    d.count += u.count;
    d.withYou += u.withYou;
    domains.set(u.source.domain, d);
  }
  const kinds = new Map<SourceKind, number>();
  for (const u of urls) kinds.set(u.source.kind, (kinds.get(u.source.kind) ?? 0) + u.count);
  return { urls, domains: [...domains.values()].sort((a, b) => b.count - a.count), kinds: [...kinds.entries()].sort((a, b) => b[1] - a[1]), total: urls.reduce((s, u) => s + u.count, 0) };
}

/** Prompts where competitors are named and the brand isn't, most-missed first. */
export function missed(report: Report) {
  const weight: Record<Intent, number> = { transactional: 3, commercial: 3, local: 3, comparison: 2, trust: 1.5, informational: 1 };
  return report.prompts
    .filter((p) => !p.branded)
    .map((p) => {
      const v = p.results.filter(valid);
      const absent = v.filter((r) => !r.mentioned && r.competitors.length).length;
      const rivals = new Map<string, number>();
      v.forEach((r) => r.competitors.forEach((c) => rivals.set(c, (rivals.get(c) ?? 0) + 1)));
      return { prompt: p, absentRate: v.length ? absent / v.length : 0, rivals: [...rivals.entries()].sort((a, b) => b[1] - a[1]), priority: (v.length ? absent / v.length : 0) * weight[p.intent] };
    })
    .filter((m) => m.absentRate > 0)
    .sort((a, b) => b.priority - a.priority);
}

export function summary(report: Report) {
  const all = rates(allResults(report.prompts));
  const board = leaderboard(report);
  const rank = board.findIndex((r) => r.you) + 1;
  const engines = byEngine(report).filter((e) => e.status === "measured");
  const sorted = [...engines].sort((a, b) => b.score - a.score);
  return {
    score: score(all),
    rates: all,
    rank,
    of: board.length,
    strongest: sorted[0],
    weakest: sorted[sorted.length - 1],
    measured: engines,
    validResponses: all.valid,
    failedResponses: allResults(report.prompts).filter((r) => r.failed).length,
  };
}

export const pct = (x: number) => `${Math.round(x * 100)}%`;
export const INTENT_LABEL: Record<Intent, string> = {
  informational: "Informational",
  commercial: "Commercial investigation",
  transactional: "Transactional",
  comparison: "Comparison",
  trust: "Trust & reputation",
  local: "Location-specific",
};
export const KIND_LABEL: Record<SourceKind, string> = {
  own: "Your website",
  competitor: "Competitor websites",
  review: "Review sites",
  publication: "Industry publications",
  directory: "Business directories",
  forum: "Forums & communities",
  news: "News & editorial",
  other: "Other resources",
};
export const engineLabel = (e: EngineKey, labels: Record<string, string>) => (e === "copilot" ? "Microsoft Copilot" : labels[e] ?? e);
