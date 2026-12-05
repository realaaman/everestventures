import { KIND_LABEL } from "@/lib/report/metrics";
import { ENGINE_LABELS } from "@/lib/scan/types";
import type { GeoResult } from "./types";

// Downloadable documents built from a GEO result, in the browser.

const cell = (v: unknown) => {
  const s = v === null || v === undefined ? "" : String(v);
  // Quote everything; neutralise spreadsheet formulas.
  return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};
const csv = (head: string[], rows: unknown[][]) => "﻿" + [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
const pct = (x: number) => `${Math.round(x * 100)}%`;

export function answersCsv(r: GeoResult) {
  return csv(
    ["Prompt #", "Wording #", "Ask #", "Engine", "Model", "Question asked", "Named you", "Recommended you", "Position", "Sentiment", "Brands named", "Sources cited", "Error / no answer", "Collected at", "Answer"],
    r.answers.map((a) => [a.promptIndex + 1, a.variant + 1, a.run + 1, ENGINE_LABELS[a.engine], a.model ?? "", a.prompt, a.named ? "yes" : "no", a.recommended ? "yes" : "no", a.position ?? "", a.sentiment ?? "", a.brands.map((b) => b.name).join("; "), a.citations.map((c) => c.url).join(" "), a.error ?? (a.noAnswer ? "no AI answer" : ""), a.at, a.text]),
  );
}

export function leaderboardCsv(r: GeoResult) {
  return csv(
    ["Rank", "Brand", "Domain", "You", "Mention rate", "Recommendation rate", "Own site cited", "Avg. position", "Share of voice", "Mentions"],
    r.leaderboard.map((b, i) => [i + 1, b.name, b.domain ?? "", b.you ? "yes" : "", pct(b.mentionRate), pct(b.recommendationRate), b.domain ? pct(b.citationRate) : "", b.avgPosition?.toFixed(1) ?? "", pct(b.share), b.mentions]),
  );
}

export function sourcesCsv(r: GeoResult) {
  return csv(
    ["URL", "Domain", "Title", "Type", "Times cited", "Cited with you", "Brands it came with", "Suggested action"],
    r.citations.sources.map((s) => [s.url, s.domain, s.title ?? "", KIND_LABEL[s.kind], s.count, s.withYou, s.competitors.join("; "), s.action]),
  );
}

export function actionPlanMd(r: GeoResult) {
  const group = { immediate: "Do now", short: "Next 30 days", long: "Next 90 days" } as const;
  const lines = [`# AI visibility action plan: ${r.brand}`, "", `Measured ${new Date(r.createdAt).toDateString()} · ${r.domain} · ${r.config.country}`, "", `**Biggest opportunity:** ${r.summary.opportunity}`, ""];
  (Object.keys(group) as (keyof typeof group)[]).forEach((g) => {
    const items = r.actions.filter((a) => a.group === g);
    if (!items.length) return;
    lines.push(`## ${group[g]}`, "");
    items.forEach((a) => lines.push(`- [ ] **${a.title}** (${a.priority} priority, ${a.effort} effort, ${a.owner})`, `  - ${a.evidence}`));
    lines.push("");
  });
  return lines.join("\n");
}

export function briefsMd(r: GeoResult) {
  const lines = [`# Content briefs: ${r.brand}`, ""];
  r.content.forEach((c, i) => {
    lines.push(`## ${i + 1}. ${c.title}`, "", `- Target prompt: ${c.prompt}`, `- Format: ${c.format} · intent: ${c.intent} · priority: ${c.priority} · effort: ${c.effort}`, `- Why: ${c.evidence}`, "", "### Sections", ...c.headings.map((h) => `- ${h}`), "", "### Must cover", ...c.topics.map((t) => `- ${t}`), "");
    if (c.examples.length) lines.push("### Cited examples", ...c.examples.map((u) => `- ${u}`), "");
  });
  if (!r.content.length) lines.push("No content briefs were generated for this report.");
  return lines.join("\n");
}

export function summaryMd(r: GeoResult) {
  const o = r.overall;
  return [
    `# GEO report: ${r.brand}`,
    "",
    `${r.domain} · ${r.config.country}, ${r.config.language} · ${new Date(r.createdAt).toDateString()}`,
    "",
    `| Measure | Value |`,
    `|---|---|`,
    `| Visibility score | ${o.visibility.score}/100 (range ${o.visibility.range.low}–${o.visibility.range.high}) |`,
    `| Named in | ${pct(o.rates.mention)} of ${r.totals.valid} valid answers |`,
    `| Recommended in | ${pct(o.rates.recommendation)} |`,
    `| Own site cited | ${pct(o.rates.citation)} |`,
    `| Prompt competition | ${o.competition.score}${o.competition.band ? ` (${o.competition.band})` : ""} |`,
    `| Entry difficulty | ${o.difficulty.score} |`,
    `| Rank | ${o.rank ? `#${o.rank} of ${o.of}` : "not named"} |`,
    "",
    "## Summary",
    r.summary.text,
    "",
    `**Biggest opportunity:** ${r.summary.opportunity}`,
    "",
    "## Prompts",
    ...r.prompts.map((p) => `- ${p.text}: visibility ${p.visibility.score}, named ${pct(p.rates.mention)}, competition ${p.competition.score}, difficulty ${p.difficulty.score}`),
    "",
    "## Top brands",
    ...r.leaderboard.slice(0, 10).map((b, i) => `${i + 1}. ${b.name}${b.you ? " (you)" : ""}: named ${pct(b.mentionRate)}`),
    "",
    `_Methodology ${r.methodology}. Measured through each provider’s API; answers vary between asks._`,
  ].join("\n");
}
