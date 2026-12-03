import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { supabaseAdmin } from "@/lib/supabase/server";
import { aiConfigured, arr, obj, str, structured } from "@/lib/sites/ai";
import { perplexityEngine } from "./engines/perplexity";
import { domainOf } from "./names";
import { buildPrompts } from "./prompts";
import type { Business, Prompt, PromptResearch } from "./types";

// Before a new business is scanned, research how real people actually ask for
// what it sells: forums, Reddit, Quora, "People also ask", comparison pages.
// Two AIs with live web search research in parallel (Claude, Perplexity); a
// third pass turns their findings into this business's own questions.

const RESEARCH_MS = 70_000;
const WRITE_MS = 40_000;

let client: Anthropic | null = null;
const anthropic = () => (client ??= new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, timeout: RESEARCH_MS, maxRetries: 1 }));

function brief(b: Business) {
  const where = b.city ? [b.neighborhood, b.city, b.region, b.country].filter(Boolean).join(", ") : `online / across ${b.country} (no single city)`;
  return [
    `Business: ${b.name}${b.website ? ` (${b.website})` : ""}`,
    `Category: ${b.category}`,
    b.description && `What they do, in the owner's words: ${b.description}`,
    `Where they serve: ${where}`,
    b.services?.length && `Services: ${b.services.join("; ")}`,
    b.reviews?.length && `What their reviewers mention: ${b.reviews.slice(0, 4).map((r) => r.text.replace(/\s+/g, " ").slice(0, 220)).join(" | ")}`,
  ].filter(Boolean).join("\n");
}

const TASK = `Research how real people look for what this business offers, as if planning which questions to test in ChatGPT.
Search the web: Reddit and Quora threads, forums and community groups, Google "People also ask", review and comparison sites, the questions competitors answer in their FAQs.
Report, as plain notes:
1. The actual questions and phrasings people use (quote them; keep their wording), and the situation they're in when they ask.
2. Who the customers are (personas) and what they worry about: price, trust, speed, legality, quality, location.
3. The words customers use vs. industry jargon.
4. Competitors or alternatives people mention.
Be specific to this business and where it operates. Do not invent quotes.`;

type Finding = { by: string; notes: string; sources: { url: string; title?: string }[] };

async function claudeResearch(b: Business): Promise<Finding> {
  const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: "user", content: `${TASK}\n\n${brief(b)}` }];
  let notes = "";
  const sources: Finding["sources"] = [];
  for (let turn = 0; turn < 3; turn++) {
    const res = await anthropic().beta.messages.create({
      model: process.env.CLAUDE_MODEL || "claude-opus-5-5",
      max_tokens: 6000,
      output_config: { effort: "low" },
      tools: [
        {
          type: "web_search_20260209",
          name: "web_search",
          max_uses: 6,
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

const SCHEMA = obj({
  summary: str("2-3 sentences: who the customers are and what they care about most, from the research"),
  prompts: arr(
    obj({
      text: str("The question exactly as this kind of customer would type or say it to ChatGPT. Never names the business."),
      intent: { type: "string", enum: ["best", "recommend", "near", "urgent", "price", "service", "trust", "compare", "how"] },
      weight: { type: "number", description: "How common this way of asking is, 0.3–1" },
      basis: str("Where it comes from, in a few words, e.g. 'Asked often on r/expats' or 'Google People also ask'"),
    }),
    "10 questions",
  ),
});

const WRITER = `You choose the 10 questions we will put to ChatGPT, Gemini, Perplexity, Claude and Google's AI to see whether they recommend a business.
Use the research notes: real phrasings, personas, worries. Every business is different, so the questions must be too: no generic "best X in city" list unless people really ask that way.
- Cover different customers and moments: someone comparing options, someone with an urgent problem, someone worried about price or trust, someone who only knows their problem, not the solution.
- Mix lengths: some short search-style, some long and conversational, the way people talk to ChatGPT ("I'm moving to the US next month and…").
- Each must be a question a good answer would name specific businesses or providers for.
- Mention the city or area where locals would; never invent a city for an online or nationwide business.
- Never include the business's own name or website.`;

/** Research, then write this business's questions. Falls back to templates if research isn't possible. */
export async function researchPrompts(b: Business, max = 10): Promise<{ prompts: Prompt[]; research: PromptResearch }> {
  const started = Date.now();
  const fallback = () => ({ prompts: buildPrompts(b, max), research: { status: "skipped" as const, ms: Date.now() - started } });
  if (!aiConfigured()) return fallback();

  const jobs: Promise<Finding>[] = [timeout(claudeResearch(b), RESEARCH_MS, "Claude research")];
  if (perplexityEngine.available()) jobs.push(timeout(perplexityResearch(b), RESEARCH_MS, "Perplexity research"));
  const settled = await Promise.allSettled(jobs);
  for (const r of settled) if (r.status === "rejected") console.error("prompt research failed", r.reason);
  const findings = settled.flatMap((r) => (r.status === "fulfilled" && r.value.notes.trim() ? [r.value] : []));

  const notes = findings.map((f) => `## Research by ${f.by}\n${f.notes.slice(0, 9000)}`).join("\n\n");
  try {
    const out = await timeout(
      structured<{ summary: string; prompts: (Prompt & { basis: string })[] }>(
        WRITER,
        `${brief(b)}\n\n${notes || "(No web research came back. Use your own knowledge of how people ask about this kind of business, and be specific to it.)"}`,
        SCHEMA,
        "medium",
      ),
      WRITE_MS,
      "question writer",
    );
    const name = b.name.toLowerCase();
    const host = b.website ? domainOf(b.website) : "";
    const seen = new Set<string>();
    const picked = out.prompts
      .map((p) => ({ text: p.text.trim().replace(/^["“]|["”]$/g, ""), intent: p.intent, weight: Math.min(1, Math.max(0.3, Number(p.weight) || 0.5)), basis: p.basis }))
      .filter((p) => {
        const t = p.text.toLowerCase();
        if (p.text.length < 10 || p.text.length > 260 || t.includes(name) || (host && t.includes(host)) || seen.has(t)) return false;
        seen.add(t);
        return true;
      })
      .slice(0, max);
    if (picked.length < 5) return fallback();
    const sources = [...new Map(findings.flatMap((f) => f.sources).map((s) => [s.url, s])).values()].slice(0, 12);
    return {
      prompts: picked.map(({ text, intent, weight }) => ({ text, intent, weight })),
      research: { status: "done", by: findings.map((f) => f.by), summary: out.summary, sources, basis: picked.map((p) => p.basis), ms: Date.now() - started },
    };
  } catch (e) {
    console.error("question writer failed", e);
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
  if (research.status === "done") {
    await db.from("scan_prompts").delete().eq("scan_id", scanId);
    const { error } = await db.from("scan_prompts").insert(prompts.map((p, i) => ({ scan_id: scanId, text: p.text, intent: p.intent, demand_weight: p.weight, position: i })));
    if (error) throw new Error(`Could not save researched questions: ${error.message}`);
  }
  await db
    .from("scans")
    .update({ business, total_answers: (research.status === "done" ? prompts.length : (await db.from("scan_prompts").select("id", { count: "exact", head: true }).eq("scan_id", scanId)).count ?? 10) * (s.engines as string[]).length * (s.runs_per_prompt as number) })
    .eq("id", scanId);
}
