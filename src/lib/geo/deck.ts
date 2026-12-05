import type { ContentIdea, Intent, Report, SlideConfig } from "@/lib/report/types";
import { SLIDE_ORDER } from "@/lib/report/types";
import { cites, isValid } from "./metrics";
import type { GeoResult } from "./types";

// A GEO analysis as a presentation deck. Only slides backed by data from this
// analysis are shown; the rest stay hidden rather than filled with guesses.

const SHOWN = new Set(["cover", "summary", "journey", "platforms", "competitors", "prompts", "missed", "citations", "technical", "content", "outreach", "roadmap", "close"]);
const INTENTS: Intent[] = ["informational", "commercial", "transactional", "comparison", "trust", "local"];

export function geoToReport(r: GeoResult, id: string): Report {
  const slides: SlideConfig[] = SLIDE_ORDER.map((s) => ({ id: s, hidden: !SHOWN.has(s) || (s === "content" && !r.content.length) || (s === "outreach" && !r.authority.length) || (s === "technical" && !r.technical.read) }));
  const content: ContentIdea[] = r.content.map((c) => ({
    title: c.title,
    cluster: c.prompt,
    intent: (INTENTS as string[]).includes(c.intent) ? (c.intent as Intent) : "commercial",
    prompts: [c.prompt],
    competitorSources: c.examples,
    effort: c.effort,
    priority: c.priority,
    format: c.format,
    brief: [...c.headings, ...c.topics.map((t) => `Cover: ${t}`)],
  }));
  return {
    version: 1,
    methodology: "vb-1",
    id,
    sample: Boolean(r.sample),
    createdAt: r.createdAt,
    prospect: { name: r.brand, domain: r.domain, category: "", country: r.config.country, language: r.config.language },
    engines: r.config.engines.map((e) => {
      const env = r.environment.find((x) => x.engine === e);
      const any = r.answers.some((a) => a.engine === e && isValid(a));
      return { id: e, status: any ? "measured" : "failed", model: env?.model, via: env?.via };
    }),
    prompts: r.config.prompts.map((text, i) => ({
      id: `p${i}`,
      text,
      intent: "commercial",
      branded: false,
      results: r.answers
        .filter((a) => a.promptIndex === i)
        .map((a, k) => ({
          engine: a.engine,
          run: k,
          mentioned: a.named,
          recommended: a.recommended,
          cited: cites(a, r.domain),
          position: a.position,
          competitors: a.brands.filter((b) => b.name !== r.brand).map((b) => b.name),
          sources: a.citations.map((c) => c.url),
          sentiment: a.sentiment,
          excerpt: a.text.slice(0, 600),
          failed: Boolean(a.error || a.noAnswer),
        })),
    })),
    competitors: r.leaderboard.filter((b) => !b.you).map((b) => ({ name: b.name, domain: b.domain })),
    sources: r.citations.sources.map((s) => ({ url: s.url, domain: s.domain, title: s.title, kind: s.kind })),
    perception: { description: "", positioning: "", services: [], missing: [], topics: [], incorrect: [], inconsistencies: [] },
    evidence: r.answers.filter(isValid).slice(0, 24).map((a) => ({ engine: a.engine, prompt: a.prompt, text: a.text.slice(0, 900), at: a.at })),
    sentiment: { sources: { positive: 0, neutral: 0, negative: 0, mixed: 0 }, trust: [], concerns: [] },
    technical: r.technical.checks.map((c, i) => ({ id: `t${i}`, label: c.title, status: c.ok ? "pass" : "fail", detail: c.detail, urls: c.pages })),
    content,
    pageFixes: [],
    outreach: r.authority.map((a) => ({ site: a.domain, url: a.url, topic: r.config.prompts[0], competitors: a.competitors, citations: a.count, reason: a.reason, approach: a.approach })),
    growth: { opportunities: null, targetRate: 0.3, ctr: 0.1, conversion: 0.1, customerValue: null },
    roadmap: r.actions.map((a) => ({
      phase: a.group === "immediate" ? 1 : a.group === "short" ? 2 : 3,
      action: a.title,
      priority: a.priority,
      effort: a.effort,
      owner: a.owner,
      evidence: a.evidence,
      measure: "Re-check these prompts and compare mention rate",
      due: a.group === "immediate" ? "This week" : a.group === "short" ? "Within 30 days" : "Within 90 days",
    })),
    slides,
    limitations: [
      `Measured through each provider’s API in ${r.config.language}, for ${r.config.country}. Signed-in consumer apps can personalise answers.`,
      "AI answers vary between asks and over time; this is a snapshot.",
      "Scores are Visibloom’s own summaries of the answers, not metrics any AI provider uses.",
    ],
  };
}
