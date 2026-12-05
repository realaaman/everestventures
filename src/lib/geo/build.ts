import { ENGINE_LABELS, type EngineId } from "@/lib/scan/types";
import { KIND_LABEL } from "@/lib/report/metrics";
import type { SourceKind } from "@/lib/report/types";
import { ENGINE_OPTIONS } from "./config";
import { FOCUSED, METHOD, cleanUrl, competition, meanScored, difficulty, funnel, isValid, leaderboard, ownsDomain, rates, sourceTable, topicCoverage, visibility } from "./metrics";
import type { Action, Authority, CrawlerRow, GapRow, GeoAnswer, GeoConfig, GeoResult, PromptStats } from "./types";
import type { Insights } from "./ai";

// Turns stored evidence into the report. Pure: the live analysis and the public
// sample both go through here, so the sample shows exactly what real reports do.

export type SiteFacts = {
  read: boolean;
  error?: string;
  checks: { id: string; title: string; ok: boolean; detail: string; pages?: string[] }[];
  blockedBots: string[];
  pages: { url: string; title: string; h1: string[]; words: number; hasFaq: boolean; schemaTypes: string[] }[];
};

export type RivalSite = { name: string; domain: string; facts: SiteFacts };

const CRAWLERS: Omit<CrawlerRow, "allowed">[] = [
  { bot: "OAI-SearchBot", owner: "OpenAI", purpose: "search", implication: "Lets ChatGPT’s search find and link your pages. Blocking it can keep you out of ChatGPT search answers." },
  { bot: "ChatGPT-User", owner: "OpenAI", purpose: "user", implication: "Fetches a page when a ChatGPT user asks about it. Blocking it stops ChatGPT reading your page on request." },
  { bot: "GPTBot", owner: "OpenAI", purpose: "training", implication: "Collects content to train OpenAI’s models. Blocking it doesn’t remove you from ChatGPT search; it’s a business choice." },
  { bot: "PerplexityBot", owner: "Perplexity", purpose: "search", implication: "Lets Perplexity read and cite your pages. Blocking it makes citations much less likely." },
  { bot: "Googlebot", owner: "Google", purpose: "search", implication: "Google Search, including AI Overviews and AI Mode. Blocking it removes you from Google." },
  { bot: "Google-Extended", owner: "Google", purpose: "training", implication: "Controls use of your content for Gemini models and grounding. It doesn’t affect Google Search or AI Overviews." },
  { bot: "Bingbot", owner: "Microsoft", purpose: "search", implication: "Bing search, which also feeds Microsoft Copilot answers." },
  { bot: "ClaudeBot", owner: "Anthropic", purpose: "training", implication: "Collects content for Anthropic’s models. Blocking it is a business choice." },
];

function environment(answers: GeoAnswer[], cfg: GeoConfig) {
  return cfg.engines.map((e: EngineId) => {
    const model = answers.find((a) => a.engine === e && a.model)?.model;
    const via = ENGINE_OPTIONS.find((o) => o.id === e)?.via ?? "";
    const location =
      e === "google_aio" || e === "google_ai_mode"
        ? `Google results for ${cfg.country}, mobile`
        : e === "chatgpt"
          ? `Approximate user location: ${cfg.country}`
          : `Location stated in the instructions: ${cfg.country}`;
    return { engine: e, model, via, location, limits: `Measured through the provider’s API in ${cfg.language}. It can differ from what a signed-in person sees in the consumer app, which may be personalised.` };
  });
}

function gaps(you: SiteFacts, rival: RivalSite | undefined, prompt: string, youNamed: number, rivalNamed: number, youCited: number, rivalCited: number): GapRow[] {
  const topical = (f: SiteFacts) => topicCoverage(f.pages, prompt) >= FOCUSED;
  const comparison = (f: SiteFacts) => f.pages.some((p) => /\b(vs|versus|compare|comparison|alternative)/i.test(`${p.url} ${p.title}`));
  const schema = (f: SiteFacts) => [...new Set(f.pages.flatMap((p) => p.schemaTypes))].slice(0, 4).join(", ") || "None found";
  const words = (f: SiteFacts) => (f.pages.length ? `${Math.round(f.pages.reduce((s, p) => s + p.words, 0) / f.pages.length)} words` : "—");
  const r = rival?.facts;
  const yes = (b: boolean | undefined) => (b === undefined ? "Not checked" : b ? "Yes" : "No");
  const rows: GapRow[] = [
    { aspect: "Named in AI answers", you: `${youNamed}`, leader: `${rivalNamed}`, observed: true, note: "Counted from the collected answers." },
    { aspect: "Own site cited as a source", you: `${youCited}`, leader: `${rivalCited}`, observed: true, note: "Counted from the citations each engine returned." },
  ];
  if (you.read || r?.read) {
    rows.push(
      { aspect: "A page focused on this prompt", you: you.read ? yes(topical(you)) : "Not read", leader: r?.read ? yes(topical(r)) : "Not read", observed: true, note: "Hypothesis: a page that matches the question makes it easier for AI to cite you." },
      { aspect: "Comparison or alternatives content", you: you.read ? yes(comparison(you)) : "Not read", leader: r?.read ? yes(comparison(r)) : "Not read", observed: true, note: "Hypothesis: comparison pages are often cited for “best” and “vs” questions." },
      { aspect: "FAQ content", you: you.read ? yes(you.pages.some((p) => p.hasFaq)) : "Not read", leader: r?.read ? yes(r.pages.some((p) => p.hasFaq)) : "Not read", observed: true, note: "Question-and-answer content matches how people ask AI." },
      { aspect: "Structured data", you: you.read ? schema(you) : "Not read", leader: r?.read ? schema(r) : "Not read", observed: true, note: "schema.org markup states facts unambiguously." },
      { aspect: "Average page depth", you: you.read ? words(you) : "Not read", leader: r?.read ? words(r) : "Not read", observed: true, note: "Across the pages we read; not every page on the site." },
      { aspect: "AI crawler access", you: you.read ? (you.blockedBots.length ? `Blocks ${you.blockedBots.join(", ")}` : "Open") : "Not read", leader: r?.read ? (r.blockedBots.length ? `Blocks ${r.blockedBots.join(", ")}` : "Open") : "Not read", observed: true, note: "From each site’s robots.txt." },
    );
  }
  return rows;
}

function rulesSummary(brand: string, res: Pick<GeoResult, "overall" | "leaderboard">) {
  const r = res.overall.rates;
  const leader = res.leaderboard.find((b) => !b.you);
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  const text = `${brand} was named in ${pct(r.mention)} of ${r.valid} valid AI answers and explicitly recommended in ${pct(r.recommendation)}. ${leader ? `${leader.name} led the answers, named in ${pct(leader.mentionRate)} of them.` : "No competitor was named consistently."} Your own site was cited in ${pct(r.citation)} of answers.`;
  const opportunity = r.mention === 0 ? "Start with the sources and content gaps below: AI isn’t naming you yet for these prompts." : "Build on the prompts where you already appear, and close the source gaps where competitors are cited instead.";
  return { text, opportunity };
}

/** The prompt where the brand is strongest (ties: the first one asked). */
export const corePrompt = (prompts: PromptStats[]) => [...prompts].sort((a, b) => b.rates.mention - a.rates.mention || a.index - b.index)[0];

export function buildResult(input: {
  cfg: GeoConfig;
  brand: string;
  answers: GeoAnswer[];
  site: SiteFacts;
  rival?: RivalSite;
  insights?: Insights | null;
  sample?: boolean;
  createdAt?: string;
}): GeoResult {
  const { cfg, brand, site } = input;
  const answers = input.answers.map((a) => ({ ...a, citations: a.citations.map((c) => ({ ...c, url: cleanUrl(c.url) })) }));
  const domain = cfg.domain;
  const given = [...cfg.competitors, ...(input.rival ? [input.rival.domain] : [])];
  // Competitors' own sites: the ones we were given plus any the leaderboard recognises.
  const competitorDomains = [...new Set([...given, ...leaderboard(answers, brand, domain, given).flatMap((b) => (!b.you && b.domain ? [b.domain] : []))])];
  // Blocking a training-only crawler (e.g. GPTBot) doesn't stop AI search reading you.
  const searchBlocked = site.blockedBots.filter((b) => CRAWLERS.find((c) => c.bot === b)?.purpose !== "training");
  const tech = site.read ? site.checks.map((c) => ({ id: c.id, ok: c.id === "ai-crawlers" ? !searchBlocked.length : c.ok })) : undefined;
  const pagesFor = site.read ? site.pages : undefined;

  const prompts: PromptStats[] = cfg.prompts.map((text, index) => {
    const mine = answers.filter((a) => a.promptIndex === index);
    const variantIds = [...new Set(mine.map((a) => a.variant))].sort((a, b) => a - b);
    const board = leaderboard(mine, brand, domain, competitorDomains);
    return {
      index,
      text,
      variants: variantIds.map((variant) => {
        const vs = mine.filter((a) => a.variant === variant);
        return { variant, text: vs[0]?.prompt ?? text, rates: rates(vs, domain) };
      }),
      rates: rates(mine, domain),
      visibility: visibility(mine, domain),
      competition: competition(mine, brand),
      difficulty: difficulty(mine, { domain, brand, competitorDomains, pages: pagesFor, technical: tech, prompt: text }),
      leaderboard: board,
    };
  });

  const board = leaderboard(answers, brand, domain, competitorDomains);
  const overallRates = rates(answers, domain);
  const sources = sourceTable(answers, brand, domain, competitorDomains);
  const kinds = new Map<SourceKind, number>();
  sources.forEach((s) => kinds.set(s.kind, (kinds.get(s.kind) ?? 0) + s.count));
  const domains = new Map<string, number>();
  sources.forEach((s) => domains.set(s.domain, (domains.get(s.domain) ?? 0) + s.count));
  const total = sources.reduce((s, x) => s + x.count, 0);
  const youRow = board.findIndex((b) => b.you);

  // The rival to compare against: the leader on the prompt where you're strongest (your core
  // topic), so an unrelated prompt's leader isn't presented as your main competitor.
  const core = corePrompt(prompts);
  const rivalRow = (input.rival && board.find((b) => b.name === input.rival!.name)) || core.leaderboard.find((b) => !b.you) || board.find((b) => !b.you);
  const valid = answers.filter(isValid);
  const rivalCited = rivalRow?.domain ? valid.filter((a) => a.citations.some((c) => ownsDomain(c.domain, rivalRow.domain!))).length : 0;

  const authority: Authority[] = sources
    // Government and university pages don't take outreach.
    .filter((s) => s.kind !== "own" && s.kind !== "competitor" && s.competitors.length && s.withYou < s.count && !/\.(gov|edu|mil)(\.[a-z]{2})?$/i.test(s.domain))
    .slice(0, 10)
    .map((s) => ({
      domain: s.domain,
      url: s.url,
      count: s.count,
      competitors: s.competitors,
      kind: s.kind,
      reason: `Cited ${s.count}× in answers that named ${s.competitors.slice(0, 3).join(", ")}${s.withYou ? `, and ${s.withYou}× alongside you` : ", never alongside you"}.`,
      approach: s.action,
    }));

  const base = {
    overall: {
      rates: overallRates,
      visibility: visibility(answers, domain),
      competition: meanScored(prompts.map((p) => p.competition)),
      difficulty: difficulty(answers, { domain, brand, competitorDomains, pages: pagesFor, technical: tech, prompt: cfg.prompts.join(" ") }),
      rank: youRow >= 0 && board[youRow].mentions > 0 ? youRow + 1 : null,
      of: board.length,
    },
    leaderboard: board,
  };
  const rules = rulesSummary(brand, base);
  const ins = input.insights;
  const validUrls = new Set(sources.map((s) => s.url));
  const content = (ins?.content ?? []).map((c) => ({ ...c, examples: c.examples.filter((u) => validUrls.has(u)) }));

  const actions: Action[] = [];
  const blockedSearch = searchBlocked;
  if (blockedSearch.length) actions.push({ group: "immediate", title: `Unblock ${blockedSearch.join(", ")} in robots.txt`, priority: "high", evidence: "Your robots.txt blocks search crawlers that AI assistants use to read and cite pages.", effort: "low", area: "Citation", owner: "Web developer" });
  for (const c of site.checks.filter((x) => !x.ok && ["js-only", "https", "sitemap"].includes(x.id))) actions.push({ group: "immediate", title: c.title, priority: c.id === "js-only" ? "high" : "medium", evidence: c.detail, effort: "medium", area: "Technical access", owner: "Web developer" });
  const contentPart = prompts.flatMap((p) => p.difficulty.parts).find((p) => p.id === "content" && p.value !== null && p.value > 0 && p.value < 100);
  if (contentPart) actions.push({ group: "immediate", title: "Sharpen your most relevant existing page", priority: "medium", evidence: contentPart.detail, effort: "low", area: "Mention", owner: "Marketing" });
  content.slice(0, 3).forEach((c) => actions.push({ group: "short", title: `Publish: ${c.title}`, priority: c.priority, evidence: c.evidence, effort: c.effort, area: c.format, owner: "Marketing" }));
  if (!content.length && overallRates.mention < 0.5) actions.push({ group: "short", title: "Publish a page that answers each prompt directly", priority: "high", evidence: `You were named in ${Math.round(overallRates.mention * 100)}% of answers.`, effort: "medium", area: "Mention", owner: "Marketing" });
  authority.slice(0, 2).forEach((a) => actions.push({ group: "long", title: `Earn accurate inclusion on ${a.domain}`, priority: a.count >= 3 ? "high" : "medium", evidence: a.reason, effort: "medium", area: KIND_LABEL[a.kind], owner: "Owner / PR" }));
  actions.push({ group: "long", title: "Track these prompts and re-measure monthly", priority: "medium", evidence: "AI answers change between asks and over time; one check is a snapshot.", effort: "low", area: "Monitoring", owner: "Owner" });

  return {
    methodology: METHOD.id,
    createdAt: input.createdAt ?? new Date().toISOString(),
    sample: input.sample,
    brand,
    domain,
    config: { prompts: cfg.prompts, engines: cfg.engines, country: cfg.country, language: cfg.language, runs: cfg.runs, variations: cfg.variations, goal: cfg.goal },
    environment: environment(answers, cfg),
    totals: { responses: answers.length, valid: valid.length, failed: overallRates.failed, noAnswer: overallRates.noAnswer, prompts: cfg.prompts.length, wordings: new Set(answers.map((a) => `${a.promptIndex}:${a.variant}`)).size },
    ...base,
    prompts,
    funnel: funnel(answers, domain, board, { read: site.read, blocked: searchBlocked }),
    citations: {
      total,
      unique: domains.size,
      own: sources.filter((s) => s.kind === "own").reduce((a, s) => a + s.count, 0),
      competitor: sources.filter((s) => s.kind === "competitor").reduce((a, s) => a + s.count, 0),
      thirdParty: sources.filter((s) => s.kind !== "own" && s.kind !== "competitor").reduce((a, s) => a + s.count, 0),
      kinds: [...kinds.entries()].map(([kind, count]) => ({ kind, count })).sort((a, b) => b.count - a.count),
      domains: [...domains.entries()].map(([d, count]) => ({ domain: d, count })).sort((a, b) => b.count - a.count).slice(0, 15),
      sources: sources.slice(0, 40),
    },
    gaps: gaps(site, input.rival, core.text, valid.filter((a) => a.named).length, rivalRow?.mentions ?? 0, valid.filter((a) => a.citations.some((c) => ownsDomain(c.domain, domain))).length, rivalCited),
    technical: {
      read: site.read,
      error: site.error,
      checks: site.checks.map(({ title, ok, detail, pages }) => ({ title, ok, detail, pages })),
      crawlers: CRAWLERS.map((c) => ({ ...c, allowed: site.read ? !site.blockedBots.includes(c.bot) : null })),
    },
    related: ins?.related ?? [],
    content,
    authority,
    actions,
    summary: ins ? { text: ins.summary, opportunity: ins.opportunity, by: "ai" } : { ...rules, by: "rules" },
    answers,
  };
}

export const engineLabel = (e: EngineId) => ENGINE_LABELS[e];

/** Plain-text evidence for the insights writer: numbers and short excerpts only. */
export function evidenceText(res: GeoResult) {
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  const lines = [
    `Brand: ${res.brand} (${res.domain}). Country: ${res.config.country}. Engines: ${res.config.engines.map(engineLabel).join(", ")}.`,
    `Overall: ${res.totals.valid} valid answers. Mention ${pct(res.overall.rates.mention)}, recommendation ${pct(res.overall.rates.recommendation)}, own-site citation ${pct(res.overall.rates.citation)}. Visibility score ${res.overall.visibility.score}. Competition ${res.overall.competition.score}. Entry difficulty ${res.overall.difficulty.score}.`,
    `Leaderboard: ${res.leaderboard.slice(0, 8).map((b) => `${b.you ? "[YOU] " : ""}${b.name} ${pct(b.mentionRate)}`).join("; ")}.`,
    ...res.prompts.map((p) => `Prompt "${p.text}": mention ${pct(p.rates.mention)}, recommendation ${pct(p.rates.recommendation)}, competition ${p.competition.score}. Wordings: ${p.variants.map((v) => `"${v.text}"`).join(" | ")}`),
    `Top cited URLs: ${res.citations.sources.slice(0, 15).map((s) => `${s.url} (${KIND_LABEL[s.kind]}, ${s.count}×, names ${s.competitors.slice(0, 3).join("/") || "no brands"}${s.withYou ? ", with you" : ""})`).join("; ")}.`,
    `Technical: ${res.technical.read ? res.technical.checks.filter((c) => !c.ok).map((c) => c.title).join("; ") || "no issues found" : "site not readable"}.`,
    "Answer excerpts:",
    ...res.answers.filter(isValid).slice(0, 12).map((a) => `- [${engineLabel(a.engine)}] ${a.text.replace(/\s+/g, " ").slice(0, 400)}`),
  ];
  return lines.join("\n");
}

/** Apply later display fixes to a stored result without re-measuring (older reports). */
export function polish(r: GeoResult): GeoResult {
  const official = (d: string) => /\.(gov|edu|mil)(\.[a-z]{2})?$/i.test(d);
  return {
    ...r,
    overall: { ...r.overall, competition: r.prompts.length > 1 ? meanScored(r.prompts.map((p) => p.competition)) : r.overall.competition },
    citations: { ...r.citations, sources: r.citations.sources.map((s) => ({ ...s, url: cleanUrl(s.url) })) },
    authority: r.authority.filter((a) => !official(a.domain)).map((a) => ({ ...a, url: cleanUrl(a.url) })),
    actions: r.actions.filter((a) => !/^Earn accurate inclusion on /.test(a.title) || !official(a.title.replace(/^Earn accurate inclusion on /, ""))),
    content: r.content.map((c) => ({ ...c, examples: c.examples.map(cleanUrl) })),
    answers: r.answers.map((a) => ({ ...a, citations: a.citations.map((c) => ({ ...c, url: cleanUrl(c.url) })) })),
  };
}
