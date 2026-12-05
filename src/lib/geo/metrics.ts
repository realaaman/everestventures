import { normalize, sameBusiness } from "@/lib/scan/names";
import { wilson } from "@/lib/report/metrics";
import type { SourceKind } from "@/lib/report/types";
import type { Band, BrandRow, DifficultyPart, FunnelStage, GeoAnswer, Rates, Scored, SourceRow } from "./types";

// Methodology geo-1. Everything is computed from stored answers, so a report can
// be recalculated at any time; a future formula gets a new id and old reports
// keep theirs. None of these scores is a metric any AI provider uses.
//
// Rates are over VALID answers: the engine answered (no error) and gave an
// answer to score (Google showed an AI Overview; the AI didn't just ask a
// clarifying question).
//   mention rate        = answers naming the brand / valid
//   recommendation rate = answers explicitly suggesting the brand / valid
//   direct citation rate= answers citing the brand's own domain / valid
//   prominence          = mean of 1/position when named in a numbered list,
//                         0.5 when named outside one, 0 when absent
//   visibility score    = 100 × (0.40 mention + 0.30 recommendation + 0.15 citation + 0.15 prominence)
//
// Prompt competition (heuristic, not yet calibrated against outcomes) measures
// how concentrated and stable the answers are around a few brands other than yours:
//   0.30 consistency   how reliably the top 3 brands appear
//   0.25 top-3 share   their share of all brand mentions
//   0.15 concentration normalised Herfindahl index of brand mentions
//   0.15 source conc.  top 3 cited domains' share of citations (skipped if no citations)
//   0.15 stability     overlap of the top 3 across same-intent rewordings (skipped with one wording)
// multiplied by the share of answers that name any brand at all.
//
// Entry difficulty is specific to the brand: a weighted mean of the measured
// parts in `difficulty()`; parts we couldn't measure are left out and shown as such.
//
// Ranges are 80% bootstrap intervals (resampling answers, seeded so a report
// always shows the same numbers). Bands are only named when the range doesn't
// straddle more than two of them.

export const METHOD = {
  id: "geo-1" as const,
  visibility: { mention: 0.4, recommendation: 0.3, citation: 0.15, prominence: 0.15 },
  competition: { consistency: 0.3, top3: 0.25, hhi: 0.15, sources: 0.15, stability: 0.15 },
  difficulty: { presence: 0.25, citation: 0.15, thirdParty: 0.15, content: 0.15, technical: 0.1, leader: 0.1, competition: 0.1 },
  minValid: 10,
};

export const BANDS: [number, Band][] = [
  [80, "Dominated"],
  [60, "Highly competitive"],
  [40, "Competitive"],
  [20, "Low competition"],
  [0, "Open opportunity"],
];
const bandIndex = (s: number) => BANDS.findIndex(([min]) => s >= min);
export const bandOf = (s: number): Band => BANDS[bandIndex(s)][1];
export const difficultyLabel = (s: number) => (s >= 65 ? "Harder" : s >= 35 ? "Moderate" : "Easier");

export const isValid = (a: GeoAnswer) => !a.error && !a.noAnswer;
const host = (d: string) => d.toLowerCase().replace(/^www\./, "");
export const ownsDomain = (citationDomain: string, domain: string) => {
  const c = host(citationDomain);
  const d = host(domain);
  return c === d || c.endsWith(`.${d}`);
};
export const cites = (a: GeoAnswer, domain: string) => a.citations.some((c) => ownsDomain(c.domain, domain));

function rng(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** 80% bootstrap range of `f` over resampled answers. */
function bootstrap(answers: GeoAnswer[], f: (s: GeoAnswer[]) => number, n = 200) {
  if (answers.length < 2) {
    const v = f(answers);
    return { low: v, high: v };
  }
  const r = rng(answers.length * 7919 + 17);
  const vals: number[] = [];
  for (let i = 0; i < n; i++) vals.push(f(answers.map(() => answers[Math.floor(r() * answers.length)])));
  vals.sort((a, b) => a - b);
  return { low: vals[Math.floor(n * 0.1)], high: vals[Math.ceil(n * 0.9) - 1] };
}

export function rates(answers: GeoAnswer[], domain: string): Rates {
  const v = answers.filter(isValid);
  const n = v.length || 1;
  const named = v.filter((a) => a.named);
  const rec = v.filter((a) => a.recommended);
  const cited = v.filter((a) => cites(a, domain));
  const positions = named.filter((a) => a.ordered && a.position).map((a) => a.position!);
  const prominence = v.reduce((s, a) => s + (!a.named ? 0 : a.ordered && a.position ? 1 / a.position : 0.5), 0) / n;
  return {
    valid: v.length,
    failed: answers.filter((a) => a.error).length,
    noAnswer: answers.filter((a) => !a.error && a.noAnswer).length,
    mention: named.length / n,
    recommendation: rec.length / n,
    citation: cited.length / n,
    prominence,
    avgPosition: positions.length ? positions.reduce((a, b) => a + b, 0) / positions.length : null,
    ci: { mention: wilson(named.length, v.length), recommendation: wilson(rec.length, v.length), citation: wilson(cited.length, v.length) },
  };
}

const visibilityOf = (answers: GeoAnswer[], domain: string) => {
  const r = rates(answers, domain);
  const w = METHOD.visibility;
  return 100 * (w.mention * r.mention + w.recommendation * r.recommendation + w.citation * r.citation + w.prominence * r.prominence);
};

export function visibility(answers: GeoAnswer[], domain: string): Scored {
  const v = answers.filter(isValid);
  const range = bootstrap(v, (s) => visibilityOf(s, domain));
  return { score: Math.round(visibilityOf(v, domain)), range: { low: Math.round(range.low), high: Math.round(range.high) }, band: null, lowConfidence: v.length < METHOD.minValid };
}

/** Brands other than the prospect, per valid answer, de-duplicated by name. */
function rivalsIn(a: GeoAnswer, brand: string) {
  const out: string[] = [];
  for (const b of a.brands) if (!sameBusiness(b.name, brand) && !out.some((o) => sameBusiness(o, b.name))) out.push(b.name);
  return out;
}

function canonical(names: string[]) {
  // Map every spelling to the first spelling seen, so "Acme" and "Acme Plumbing" count once.
  const keys: string[] = [];
  const map = new Map<string, string>();
  for (const n of names) {
    const k = keys.find((x) => sameBusiness(x, n)) ?? n;
    if (!keys.includes(k)) keys.push(k);
    map.set(n, k);
  }
  return map;
}

const top3 = (counts: Map<string, number>) => [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);

function competitionOf(answers: GeoAnswer[], brand: string) {
  const v = answers.filter(isValid);
  if (!v.length) return 0;
  const per = v.map((a) => rivalsIn(a, brand));
  const canon = canonical(per.flat());
  const counts = new Map<string, number>();
  per.forEach((list) => new Set(list.map((n) => canon.get(n)!)).forEach((k) => counts.set(k, (counts.get(k) ?? 0) + 1)));
  const total = [...counts.values()].reduce((a, b) => a + b, 0);
  const naming = per.filter((l) => l.length).length / v.length;
  if (!total) return 0;
  const leaders = top3(counts);
  const consistency = leaders.reduce((s, [, c]) => s + c / v.length, 0) / leaders.length;
  const top3share = leaders.reduce((s, [, c]) => s + c, 0) / total;
  const n = counts.size;
  const h = [...counts.values()].reduce((s, c) => s + (c / total) ** 2, 0);
  const hhi = n > 1 ? (h - 1 / n) / (1 - 1 / n) : 1;

  const parts: [number, number | null][] = [[METHOD.competition.consistency, consistency], [METHOD.competition.top3, top3share], [METHOD.competition.hhi, hhi]];

  const domains = new Map<string, number>();
  v.forEach((a) => new Set(a.citations.map((c) => host(c.domain))).forEach((d) => domains.set(d, (domains.get(d) ?? 0) + 1)));
  const cTotal = [...domains.values()].reduce((a, b) => a + b, 0);
  parts.push([METHOD.competition.sources, cTotal ? top3(domains).reduce((s, [, c]) => s + c, 0) / cTotal : null]);

  const variants = [...new Set(v.map((a) => `${a.promptIndex}:${a.variant}`))];
  if (variants.length > 1) {
    const all = new Set(leaders.map(([k]) => k));
    const overlaps = variants.map((key) => {
      const sub = new Map<string, number>();
      v.forEach((a, i) => {
        if (`${a.promptIndex}:${a.variant}` !== key) return;
        new Set(per[i].map((nm) => canon.get(nm)!)).forEach((k) => sub.set(k, (sub.get(k) ?? 0) + 1));
      });
      const s = new Set(top3(sub).map(([k]) => k));
      const union = new Set([...s, ...all]);
      return union.size ? [...s].filter((k) => all.has(k)).length / union.size : 0;
    });
    parts.push([METHOD.competition.stability, overlaps.reduce((a, b) => a + b, 0) / overlaps.length]);
  } else parts.push([METHOD.competition.stability, null]);

  const measured = parts.filter((p): p is [number, number] => p[1] !== null);
  const weight = measured.reduce((s, [w]) => s + w, 0);
  return (100 * measured.reduce((s, [w, x]) => s + w * x, 0)) / weight * naming;
}

function withBand(score: number, range: { low: number; high: number }, lowConfidence: boolean): Scored {
  const r = { low: Math.round(range.low), high: Math.round(range.high) };
  const spread = Math.abs(bandIndex(r.low) - bandIndex(r.high));
  return { score: Math.round(score), range: r, band: !lowConfidence && spread <= 1 ? bandOf(score) : null, lowConfidence };
}

/** Several prompts' scores as one: their mean (pooling unrelated prompts would dilute concentration). */
export function meanScored(list: Scored[]): Scored {
  if (list.length === 1) return list[0];
  const avg = (f: (x: Scored) => number) => list.reduce((s, x) => s + f(x), 0) / list.length;
  return withBand(avg((x) => x.score), { low: avg((x) => x.range.low), high: avg((x) => x.range.high) }, list.some((x) => x.lowConfidence));
}

/** A cited URL without tracking parameters the engines add (utm_source=openai etc.). */
export function cleanUrl(u: string) {
  try {
    const x = new URL(u);
    [...x.searchParams.keys()].filter((k) => /^(utm_|ref$|ref_src$|srsltid$|gclid$|fbclid$)/i.test(k)).forEach((k) => x.searchParams.delete(k));
    return x.toString().replace(/\?$/, "");
  } catch {
    return u;
  }
}

export function competition(answers: GeoAnswer[], brand: string): Scored {
  const v = answers.filter(isValid);
  return withBand(competitionOf(v, brand), bootstrap(v, (s) => competitionOf(s, brand)), v.length < METHOD.minValid);
}

const STOP = new Set("a an the and or for of to in on at by with best top good great which what who where how is are do does should i my me near most for vs versus your our you can get".split(" "));
const stem = (w: string) => (w.length > 4 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w);
export const keywords = (s: string) => normalize(s).split(" ").filter((w) => w.length > 2 && !STOP.has(w)).map(stem);

/** Share of the prompt's keywords covered by the best-matching page (URL, title, main heading). */
export function topicCoverage(pages: { url: string; title: string; h1: string[] }[], prompt: string) {
  const kw = [...new Set(keywords(prompt))];
  if (!kw.length || !pages.length) return 0;
  return Math.max(...pages.map((p) => {
    const words = new Set(keywords(`${p.url.replace(/^https?:\/\/[^/]+/, "").replace(/[-/_.]/g, " ")} ${p.title} ${p.h1.join(" ")}`));
    return kw.filter((k) => words.has(k)).length / kw.length;
  }));
}
/** A page counts as focused on the prompt when it covers at least this share of its keywords. */
export const FOCUSED = 0.75;

export type DifficultyContext = {
  domain: string;
  brand: string;
  competitorDomains: string[];
  /** Pages read from the site: path + title + headings. Undefined when the site couldn't be read. */
  pages?: { url: string; title: string; h1: string[] }[];
  /** Key technical checks; undefined when the site couldn't be read. */
  technical?: { id: string; ok: boolean }[];
  prompt: string;
};

function difficultyParts(answers: GeoAnswer[], ctx: DifficultyContext, comp: number, board: BrandRow[]): DifficultyPart[] {
  const v = answers.filter(isValid);
  const r = rates(v, ctx.domain);
  const W = METHOD.difficulty;
  const anyCitations = v.some((a) => a.citations.length);
  const isCompetitor = (d: string) => ctx.competitorDomains.some((c) => ownsDomain(d, c));
  const third = v.flatMap((a) => a.citations.filter((c) => !ownsDomain(c.domain, ctx.domain) && !isCompetitor(c.domain)).map(() => a.named));
  const leader = board.find((b) => !b.you);
  let content: number | null = null;
  let contentDetail = "We couldn’t read your website, so this wasn’t measured.";
  if (ctx.pages?.length && keywords(ctx.prompt).length) {
    const best = topicCoverage(ctx.pages, ctx.prompt);
    content = Math.round(100 * (1 - best));
    contentDetail = best >= FOCUSED ? "You have a page clearly about this topic." : best > 0 ? "Your pages touch on this topic, but none focuses on it." : "None of the pages we read is about this topic.";
  }
  let technical: number | null = null;
  let techDetail = "We couldn’t read your website, so this wasn’t measured.";
  if (ctx.technical) {
    const key: Record<string, number> = { "ai-crawlers": 10, "js-only": 9, https: 6, sitemap: 4 };
    const relevant = ctx.technical.filter((c) => key[c.id]);
    const totalW = relevant.reduce((s, c) => s + key[c.id], 0) || 1;
    technical = Math.round((100 * relevant.filter((c) => !c.ok).reduce((s, c) => s + key[c.id], 0)) / totalW);
    techDetail = technical === 0 ? "AI crawlers can reach and read your site." : "Some pages or crawlers are blocked or hard to read. See the technical section.";
  }
  return [
    { id: "presence", label: "Existing brand mentions", weight: W.presence, value: Math.round(100 * (1 - r.mention)), detail: `You were named in ${Math.round(r.mention * 100)}% of valid answers.` },
    { id: "citation", label: "Existing citations of your site", weight: W.citation, value: anyCitations ? Math.round(100 * (1 - r.citation)) : null, detail: anyCitations ? `Your site was cited in ${Math.round(r.citation * 100)}% of answers.` : "This engine returned no citations, so this wasn’t measured." },
    { id: "thirdParty", label: "Third-party source coverage", weight: W.thirdParty, value: third.length ? Math.round(100 * (1 - third.filter(Boolean).length / third.length)) : null, detail: third.length ? `${third.filter(Boolean).length} of ${third.length} third-party citations came with answers that named you.` : "No third-party sources were cited, so this wasn’t measured." },
    { id: "content", label: "Relevant content on your site", weight: W.content, value: content, detail: contentDetail },
    { id: "technical", label: "Technical accessibility", weight: W.technical, value: technical, detail: techDetail },
    { id: "leader", label: "Leading competitor’s advantage", weight: W.leader, value: leader ? Math.round(100 * Math.max(0, Math.min(1, leader.mentionRate - r.mention))) : 0, detail: leader ? `${leader.name} was named in ${Math.round(leader.mentionRate * 100)}% of answers, you in ${Math.round(r.mention * 100)}%.` : "No competitor was named." },
    { id: "competition", label: "Prompt competition", weight: W.competition, value: Math.round(comp), detail: `The competition score for this prompt is ${Math.round(comp)}.` },
  ];
}

const weighted = (parts: DifficultyPart[]) => {
  const m = parts.filter((p) => p.value !== null);
  const w = m.reduce((s, p) => s + p.weight, 0);
  return { score: w ? m.reduce((s, p) => s + p.weight * p.value!, 0) / w : 0, coverage: w };
};

export function difficulty(answers: GeoAnswer[], ctx: DifficultyContext): Scored & { parts: DifficultyPart[] } {
  const v = answers.filter(isValid);
  const calc = (s: GeoAnswer[]) => weighted(difficultyParts(s, ctx, competitionOf(s, ctx.brand), leaderboard(s, ctx.brand, ctx.domain, ctx.competitorDomains)));
  const parts = difficultyParts(v, ctx, competitionOf(v, ctx.brand), leaderboard(v, ctx.brand, ctx.domain, ctx.competitorDomains));
  const { score, coverage } = weighted(parts);
  const range = bootstrap(v, (s) => calc(s).score, 120);
  return { score: Math.round(score), range: { low: Math.round(range.low), high: Math.round(range.high) }, band: null, lowConfidence: v.length < METHOD.minValid || coverage < 0.6, parts };
}

/** Guess a brand's domain: one the user gave us, or a cited domain that contains its name. */
function domainFor(name: string, answers: GeoAnswer[], given: string[]) {
  const tokens = normalize(name).split(" ").filter((t) => t.length >= 4 && !STOP.has(t));
  const squashed = normalize(name).replace(/ /g, "");
  const match = (d: string) => {
    const base = host(d).split(".").slice(0, -1).join("");
    return (squashed.length >= 5 && base.includes(squashed)) || (tokens.length > 0 && tokens.every((t) => base.includes(t)));
  };
  return given.find(match) ?? answers.flatMap((a) => a.citations.map((c) => host(c.domain))).find(match);
}

export function leaderboard(answers: GeoAnswer[], brand: string, domain: string, competitorDomains: string[] = []): BrandRow[] {
  const v = answers.filter(isValid);
  const n = v.length || 1;
  const per = v.map((a) => rivalsIn(a, brand));
  const canon = canonical(per.flat());
  const rows = new Map<string, { mentions: number; rec: number; pos: number[] }>();
  v.forEach((a, i) => {
    const seen = new Set<string>();
    per[i].forEach((nm) => {
      const k = canon.get(nm)!;
      if (seen.has(k)) return;
      seen.add(k);
      const row = rows.get(k) ?? { mentions: 0, rec: 0, pos: [] };
      row.mentions++;
      const b = a.brands.find((x) => sameBusiness(x.name, nm));
      if (b?.recommended) row.rec++;
      if (a.ordered) {
        const idx = a.brands.findIndex((x) => sameBusiness(x.name, nm));
        if (idx >= 0) row.pos.push(idx + 1);
      }
      rows.set(k, row);
    });
  });
  const me = rates(v, domain);
  const out: BrandRow[] = [...rows.entries()].map(([name, r]) => {
    const d = domainFor(name, v, competitorDomains);
    return {
      name,
      domain: d,
      you: false,
      mentions: r.mentions,
      mentionRate: r.mentions / n,
      recommendationRate: r.rec / n,
      citationRate: d ? v.filter((a) => cites(a, d)).length / n : 0,
      avgPosition: r.pos.length ? r.pos.reduce((a, b) => a + b, 0) / r.pos.length : null,
      share: 0,
    };
  });
  out.push({ name: brand, domain, you: true, mentions: v.filter((a) => a.named).length, mentionRate: me.mention, recommendationRate: me.recommendation, citationRate: me.citation, avgPosition: me.avgPosition, share: 0 });
  const total = out.reduce((s, r) => s + r.mentions, 0) || 1;
  out.forEach((r) => (r.share = r.mentions / total));
  return out.sort((a, b) => b.mentions - a.mentions || (a.you ? 1 : -1)).slice(0, 25);
}

const KINDS: [SourceKind, RegExp][] = [
  ["review", /(^|\.)(yelp|trustpilot|g2|capterra|tripadvisor|getapp|softwareadvice|trustradius|reviews?\.|consumeraffairs|birdeye|sitejabber)\b/],
  ["directory", /(^|\.)(directory|listings|yellowpages|bbb|angi|angieslist|thumbtack|houzz|homeadvisor|clutch|manta|mapquest|foursquare|superpages|chamberofcommerce|nextdoor|yell|bark|crunchbase|zocdoc|healthgrades|avvo|justia|findlaw|opentable|maps\.google|google\.com)\b/],
  ["forum", /(^|\.)(reddit|quora|stackexchange|stackoverflow|community\.|forum|discourse|tripadvisor\.com\/showtopic)/],
  ["news", /(^|\.)(nytimes|washingtonpost|bbc|cnn|reuters|apnews|forbes|businessinsider|cnbc|theguardian|usatoday|wsj|bloomberg|techcrunch|theverge|axios|patch|news)\b/],
  ["publication", /(\.edu$|\.gov$|wikipedia|investopedia|hubspot\.com\/blog|nerdwallet|zapier|pcmag|techradar|thisoldhouse|bobvila|familyhandyman|consumerreports|healthline|webmd|mayoclinic|medium|substack)/],
];

export function sourceKind(d: string, domain: string, competitorDomains: string[]): SourceKind {
  if (ownsDomain(d, domain)) return "own";
  if (competitorDomains.some((c) => ownsDomain(d, c))) return "competitor";
  return KINDS.find(([, re]) => re.test(host(d)))?.[0] ?? "other";
}

const ACTION: Record<SourceKind, string> = {
  own: "Keep this page current and make it the clearest answer to the question.",
  competitor: "Study what this page offers, then publish a clearer, more specific answer on your own site.",
  review: "Make sure your business is listed here with accurate details, and ask happy customers for honest reviews.",
  directory: "Claim or complete your listing so your name, services and details match your website.",
  forum: "Join the conversation honestly and helpfully; never post fake recommendations.",
  news: "Offer the outlet something genuinely newsworthy: local data, an expert view or a real story.",
  publication: "Pitch expert input or original data that would improve this resource.",
  other: "Check whether this page lists businesses like yours, and ask for accurate inclusion if it does.",
};

export function sourceTable(answers: GeoAnswer[], brand: string, domain: string, competitorDomains: string[]): SourceRow[] {
  const v = answers.filter(isValid);
  const rows = new Map<string, SourceRow>();
  for (const a of v) {
    const rivals = rivalsIn(a, brand);
    for (const c of a.citations) {
      if (!/^https?:\/\//i.test(c.url)) continue;
      const row = rows.get(c.url) ?? { url: c.url, domain: host(c.domain), title: c.title, kind: sourceKind(c.domain, domain, competitorDomains), count: 0, withYou: 0, competitors: [], action: "" };
      row.count++;
      if (a.named) row.withYou++;
      rivals.forEach((r) => !row.competitors.some((x) => sameBusiness(x, r)) && row.competitors.push(r));
      rows.set(c.url, row);
    }
  }
  return [...rows.values()]
    .map((r) => ({ ...r, competitors: r.competitors.slice(0, 6), action: ACTION[r.kind] }))
    .sort((a, b) => b.count - a.count);
}

export function funnel(answers: GeoAnswer[], domain: string, board: BrandRow[], site: { read: boolean; blocked: string[] }): FunnelStage[] {
  const r = rates(answers, domain);
  const v = answers.filter(isValid);
  const leaders = board.filter((b) => !b.you).slice(0, 3).map((b) => b.name);
  const anyCitations = v.some((a) => a.citations.length);
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  return [
    {
      id: "access",
      label: "Website accessibility",
      observable: site.read,
      appeared: site.read ? site.blocked.length === 0 : null,
      evidence: site.read ? (site.blocked.length ? `robots.txt blocks ${site.blocked.join(", ")}.` : "Your site loaded and robots.txt allows the main AI and search crawlers.") : "We couldn’t load your website.",
      competitors: [],
      gap: site.blocked.length ? "Some AI crawlers can’t read your pages." : site.read ? "No access problem found." : "Unknown.",
      action: site.blocked.length ? "Review the crawler table below before changing robots.txt." : "Nothing to fix here.",
    },
    {
      id: "retrieval",
      label: "Observed source retrieval",
      observable: false,
      appeared: null,
      evidence: "The engines we measured don’t expose which pages they searched or read, only the ones they cited. We don’t guess.",
      competitors: [],
      gap: "Not observable.",
      action: "—",
    },
    {
      id: "citation",
      label: "Source citation",
      observable: anyCitations,
      appeared: anyCitations ? r.citation > 0 : null,
      evidence: anyCitations ? `Your site was cited in ${pct(r.citation)} of answers.` : "This engine returned no citations.",
      competitors: leaders,
      gap: r.citation === 0 && anyCitations ? "Other sites are cited; yours isn’t." : "",
      action: "Publish a page that answers this prompt directly, then re-check.",
    },
    {
      id: "mention",
      label: "Brand mention",
      observable: true,
      appeared: r.mention > 0,
      evidence: `Named in ${pct(r.mention)} of ${r.valid} valid answers.`,
      competitors: leaders,
      gap: r.mention === 0 ? "AI didn’t name you for this prompt." : r.mention < 0.5 ? "You’re named in fewer than half of the answers." : "",
      action: "Close the source and content gaps below.",
    },
    {
      id: "recommendation",
      label: "Brand recommendation",
      observable: true,
      appeared: r.recommendation > 0,
      evidence: `Explicitly suggested in ${pct(r.recommendation)} of answers.`,
      competitors: leaders,
      gap: r.mention > 0 && r.recommendation < r.mention ? "You’re sometimes named without being suggested." : "",
      action: "Give AI reasons to choose you: reviews, specifics, proof.",
    },
  ];
}
