import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { supabaseAdmin } from "@/lib/supabase/server";
import { aiConfigured, arr, obj, str } from "@/lib/sites/ai";
import { scanStructured as structured, webSearchType, withScanModel } from "./claude-model";
import { perplexityEngine } from "./engines/perplexity";
import { domainOf } from "./names";
import { buildPrompts } from "./prompts";
import type { Business, Prompt, PromptResearch, Rival } from "./types";

// Before a new business is scanned, research how real people actually ask for
// what it sells (forums, Reddit, Quora, "People also ask", comparison pages)
// and who gets recommended. Two AIs with live web search research in parallel
// (Claude, Perplexity); further passes turn the findings into competitors,
// topics and this business's own questions.

const RESEARCH_MS = 75_000;
const WRITE_MS = 45_000;

let client: Anthropic | null = null;
const anthropic = () => (client ??= new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, timeout: RESEARCH_MS, maxRetries: 1 }));

export function brief(b: Business) {
  const where = b.city
    ? [b.neighborhood, b.city, b.region, b.country].filter(Boolean).join(", ")
    : `online, no single city. Customers: ${b.market || `across ${b.country}`}`;
  return [
    `Business: ${b.name}${b.website ? ` (${b.website})` : ""}`,
    `Category: ${b.category}`,
    b.description && `What they do, in the owner's words: ${b.description}`,
    b.audience && `Their customers, in the owner's words: ${b.audience}`,
    `Where they serve: ${where}`,
    b.services?.length && `Services: ${b.services.join("; ")}`,
    b.reviews?.length && `What their reviewers mention: ${b.reviews.slice(0, 4).map((r) => r.text.replace(/\s+/g, " ").slice(0, 220)).join(" | ")}`,
  ].filter(Boolean).join("\n");
}

const TASK = `Research how real people look for what this business offers, and who they end up choosing, as if planning which questions to test in ChatGPT.
Search the web: Reddit and Quora threads, forums and community groups, Google "People also ask", review and comparison sites, "best of" lists, the questions competitors answer in their FAQs.
Report, as plain notes:
1. The actual questions and phrasings people use (quote them; keep their wording), and the situation they're in when they ask.
2. Who the customers are (personas) and what they worry about: price, trust, speed, legality, quality, location.
3. The words customers use vs. industry jargon.
4. The specific competing businesses and brands that people, lists and AI recommend for this, with their websites.
Be specific to this business and where it operates. Do not invent quotes or businesses.`;

export type Source = { url: string; title?: string };
export type Research = { by: string[]; notes: string; sources: Source[] };
type Finding = { by: string; notes: string; sources: Source[] };

async function claudeResearch(b: Business): Promise<Finding> {
  return withScanModel("Claude research", (model) => claudeResearchOn(b, model));
}

async function claudeResearchOn(b: Business, model: string): Promise<Finding> {
  const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: "user", content: `${TASK}\n\n${brief(b)}` }];
  let notes = "";
  const sources: Source[] = [];
  for (let turn = 0; turn < 3; turn++) {
    const res = await anthropic().beta.messages.create({
      model,
      max_tokens: 6000,
      output_config: { effort: "low" },
      tools: [
        {
          type: webSearchType(model),
          name: "web_search",
          max_uses: 3,
          ...(b.city ? { user_location: { type: "approximate" as const, city: b.city, region: b.region ?? null, country: b.country } } : {}),
        },
      ],
      messages,
    });
    for (const block of res.content) {
      if (block.type !== "text") continue;
      notes += block.text;
      for (const c of block.citations ?? []) if (c.type === "web_search_result_location" && c.url) sources.push({ url: c.url, title: c.title ?? undefined });
    }
    if (res.stop_reason !== "pause_turn") break;
    messages.push({ role: "assistant", content: res.content });
  }
  return { by: "Claude", notes, sources };
}

async function perplexityResearch(b: Business): Promise<Finding> {
  const r = await perplexityEngine.ask(`${TASK}\n\n${brief(b)}`, b);
  return { by: "Perplexity", notes: r.text, sources: r.citations.map((c) => ({ url: c.url, title: c.title })) };
}

const timeout = <T,>(p: Promise<T>, ms: number, what: string) =>
  Promise.race([p, new Promise<never>((_, no) => setTimeout(() => no(new Error(`${what} timed out`)), ms))]);

/** Both AIs research the market at once; whatever comes back in time is used. */
export async function researchMarket(b: Business): Promise<Research> {
  if (!aiConfigured()) return { by: [], notes: "", sources: [] };
  const jobs: Promise<Finding>[] = [timeout(claudeResearch(b), RESEARCH_MS, "Claude research")];
  if (perplexityEngine.available()) jobs.push(timeout(perplexityResearch(b), RESEARCH_MS, "Perplexity research"));
  const settled = await Promise.allSettled(jobs);
  for (const r of settled) if (r.status === "rejected") console.error("market research failed", r.reason);
  const findings = settled.flatMap((r) => (r.status === "fulfilled" && r.value.notes.trim() ? [r.value] : []));
  return {
    by: findings.map((f) => f.by),
    notes: findings.map((f) => `## Research by ${f.by}\n${f.notes.slice(0, 9000)}`).join("\n\n"),
    sources: [...new Map(findings.flatMap((f) => f.sources).map((s) => [s.url, s])).values()].slice(0, 14),
  };
}

const notesOr = (notes: string) => notes || "(No web research came back. Use your own knowledge of this market, and be specific to it.)";

// ---- Competitors ----

const RIVALS = obj({
  summary: str("2-3 sentences: who the customers are and what they care about most, from the research"),
  competitors: arr(
    obj({
      name: str("The competing business or brand's name"),
      website: str("Its website domain, e.g. example.com, or empty if unknown"),
      why: str("Why customers or AI pick them, in under 12 words"),
    }),
    "Up to 8 real competitors, most relevant first",
  ),
});

export async function findCompetitors(b: Business, r: Research): Promise<{ summary: string; competitors: Rival[] }> {
  if (!aiConfigured()) return { summary: "", competitors: [] };
  const out = await timeout(
    structured<{ summary: string; competitors: { name: string; website: string; why: string }[] }>(
      `You list the real businesses that compete with this one for the same customers: the names people, review sites, "best of" lists and AI assistants recommend instead.
Only real businesses named in the research or that you are confident exist and serve the same area (or, for online businesses, the same country). Never the business itself. Never invent websites: leave empty if unsure.`,
      `${brief(b)}\n\n${notesOr(r.notes)}`,
      RIVALS,
      "low",
    ),
    WRITE_MS,
    "competitor finder",
  );
  const own = b.name.toLowerCase();
  const ownHost = b.website ? domainOf(b.website) : "";
  const seen = new Set<string>();
  const competitors = out.competitors
    .map((c) => ({ name: c.name.trim().slice(0, 80), website: cleanDomain(c.website), why: c.why.trim().slice(0, 120), source: "ai" as const }))
    .filter((c) => {
      const k = c.name.toLowerCase();
      if (!c.name || k === own || (ownHost && c.website === ownHost) || seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, 8);
  return { summary: out.summary, competitors };
}

export function cleanDomain(v?: string) {
  if (!v) return undefined;
  const d = v.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[/?#\s]/)[0];
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d) && d.length <= 100 ? d : undefined;
}

// ---- Topics and questions ----

export type Question = Prompt & { basis: string };
export type Topic = { name: string; why: string; demand: number; questions: Question[] };

const INTENTS = ["best", "recommend", "near", "urgent", "price", "service", "trust", "compare", "how"];
const QUESTION = obj({
  text: str("The question exactly as this kind of customer would type or say it to ChatGPT. Never names the business."),
  intent: { type: "string", enum: INTENTS },
  weight: { type: "number", description: "How common this way of asking is, 0.3–1" },
  basis: str("Where it comes from, in a few words, e.g. 'Asked often on r/expats' or 'Google People also ask'"),
});

const RULES = `- Every business is different, so the questions must be too: no generic "best X in city" list unless people really ask that way.
- Cover different customers and moments: someone comparing options, someone with an urgent problem, someone worried about price or trust, someone who only knows their problem, not the solution.
- Mix lengths: some short search-style, some long and conversational, the way people talk to ChatGPT ("I'm moving to the US next month and…").
- Each must be a question a good answer would name specific businesses or providers for.
- Mention the city or area where locals would; never invent a city for an online or nationwide business.
- Never include the business's own name or website. A question may name a competitor (e.g. "alternatives to X") where people really ask that way.`;

const TOPICS = obj({
  topics: arr(
    obj({
      name: str("Short topic name, 2-4 words, e.g. 'Opening a US bank account'"),
      why: str("Why customers care about this, one sentence"),
      demand: { type: "number", description: "How much customer demand this topic has, 0.3–1" },
      questions: arr(QUESTION, "3-4 questions in this topic"),
    }),
    "5-6 topics",
  ),
});

function tidy(b: Business, qs: Question[]) {
  const name = b.name.toLowerCase();
  const host = b.website ? domainOf(b.website) : "";
  const seen = new Set<string>();
  return qs
    .map((p) => ({ text: p.text.trim().replace(/^["“]|["”]$/g, ""), intent: INTENTS.includes(p.intent) ? p.intent : "recommend", weight: clamp(p.weight), basis: (p.basis ?? "").trim().slice(0, 90) }))
    .filter((p) => {
      const t = p.text.toLowerCase();
      if (p.text.length < 10 || p.text.length > 260 || t.includes(name) || (host && t.includes(host)) || seen.has(t)) return false;
      seen.add(t);
      return true;
    });
}
const clamp = (n: number) => Math.round(Math.min(1, Math.max(0.3, Number(n) || 0.5)) * 100) / 100;

/** The topics people ask AI about in this market, each with real-sounding questions. */
export async function writeTopics(b: Business, r: Research, rivals: Rival[] = []): Promise<Topic[]> {
  const out = await timeout(
    structured<{ topics: Topic[] }>(
      `You plan which questions we put to ChatGPT, Gemini, Perplexity, Claude and Google's AI to see whether they recommend a business.
Group what customers ask into topics (the broad things they care about), then write the questions for each, using the research: real phrasings, personas, worries.
${RULES}`,
      `${brief(b)}${rivals.length ? `\nCompetitors they track: ${rivals.map((c) => c.name).join(", ")}` : ""}\n\n${notesOr(r.notes)}`,
      TOPICS,
      "medium",
    ),
    WRITE_MS,
    "topic writer",
  );
  return out.topics
    .map((t) => ({ name: t.name.trim().slice(0, 60), why: t.why.trim().slice(0, 200), demand: clamp(t.demand), questions: tidy(b, t.questions).slice(0, 5) }))
    .filter((t) => t.name && t.questions.length);
}

/** Questions for a topic the owner added themselves. */
export async function questionsForTopic(b: Business, r: Research, topic: string): Promise<Topic> {
  const out = await timeout(
    structured<{ why: string; questions: Question[] }>(
      `Write the questions real customers of this business would ask ChatGPT about one topic the owner cares about.\n${RULES}`,
      `${brief(b)}\n\nTopic: ${topic}\n\n${notesOr(r.notes)}`,
      obj({ why: str("Why customers care about this topic, one sentence"), questions: arr(QUESTION, "3-4 questions") }),
      "low",
    ),
    WRITE_MS,
    "topic questions",
  );
  return { name: topic, why: out.why.trim().slice(0, 200), demand: 0.7, questions: tidy(b, out.questions).slice(0, 4) };
}

/** The best mix: every topic gets its strongest question first, then by demand. */
export function pickQuestions(topics: Topic[], max = 10) {
  const ranked = topics.map((t) => [...t.questions].sort((a, z) => z.weight - a.weight).map((q) => ({ ...q, topic: t.name, score: q.weight * t.demand })));
  const out: (Question & { topic: string })[] = [];
  for (let round = 0; out.length < max && ranked.some((r) => r.length > round); round++) {
    const layer = ranked.flatMap((r) => (r[round] ? [r[round]] : [])).sort((a, z) => z.score - a.score);
    for (const q of layer) if (out.length < max) out.push(q);
  }
  return out;
}

/** Background path (no onboarding): research, then write this business's questions. Falls back to templates. */
export async function researchPrompts(b: Business, max = 10): Promise<{ prompts: Prompt[]; research: PromptResearch }> {
  const started = Date.now();
  const fallback = () => ({ prompts: buildPrompts(b, max), research: { status: "skipped" as const, ms: Date.now() - started } });
  if (!aiConfigured()) return fallback();
  try {
    const r = await researchMarket(b);
    const [topics, rivals] = await Promise.all([writeTopics(b, r), findCompetitors(b, r).catch(() => null)]);
    const picked = pickQuestions(topics, max);
    if (picked.length < 5) return fallback();
    return {
      prompts: picked.map(({ text, intent, weight }) => ({ text, intent, weight })),
      research: {
        status: "done",
        by: r.by,
        summary: rivals?.summary,
        sources: r.sources.slice(0, 12),
        basis: picked.map((p) => p.basis),
        topics: picked.map((p) => p.topic),
        ms: Date.now() - started,
      },
    };
  } catch (e) {
    console.error("question research failed", e);
    return fallback();
  }
}

/** For a scan created with research pending: research, then swap in the new questions. Safe to call twice. */
export async function prepareScan(scanId: string) {
  const db = supabaseAdmin();
  const { data: s } = await db.from("scans").select("business, engines, runs_per_prompt, is_sample").eq("id", scanId).single();
  const b = s?.business as Business | undefined;
  if (!s || !b || b.research?.status !== "pending" || s.is_sample) return;
  const { prompts, research } = await researchPrompts(b);
  const business: Business = { ...b, research };
  let count = prompts.length;
  if (research.status === "done") {
    await db.from("scan_prompts").delete().eq("scan_id", scanId);
    const { error } = await db.from("scan_prompts").insert(prompts.map((p, i) => ({ scan_id: scanId, text: p.text, intent: p.intent, demand_weight: p.weight, position: i })));
    if (error) throw new Error(`Could not save researched questions: ${error.message}`);
  } else {
    count = (await db.from("scan_prompts").select("id", { count: "exact", head: true }).eq("scan_id", scanId)).count ?? 10;
  }
  await db.from("scans").update({ business, total_answers: count * (s.engines as string[]).length * (s.runs_per_prompt as number) }).eq("id", scanId);
}
