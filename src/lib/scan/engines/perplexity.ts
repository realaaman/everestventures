import { domainOf } from "../names";
import type { Citation } from "../types";
import { postJson } from "./http";
import { answerStyle } from "./style";
import type { Engine } from "./types";

// Perplexity's Agent API (POST /v1/agent). Sonar chat completions were retired
// on 27 Sep 2026 (403 agent_api_migration_required). The request takes an
// `input` and a speed preset; we couldn't read the official reference from our
// build environment, so the request shape is tried in a few known variants and
// the first that works is remembered. The response is read defensively.

type Item = {
  type?: string;
  content?: { type?: string; text?: string; annotations?: { type?: string; url?: string; title?: string }[] }[];
  results?: { url?: string; title?: string }[];
  text?: string;
};
type AgentRes = { output?: Item[]; output_text?: string; status?: string; error?: unknown };

const URL = "https://api.perplexity.ai/v1/agent";
let working: number | null = null; // index into VARIANTS that last succeeded

const VARIANTS: ((input: string, instructions: string, level: string) => Record<string, unknown>)[] = [
  (input, instructions, level) => ({ effort: level, input, instructions }),
  (input, instructions, level) => ({ preset: level, input, instructions }),
  (input, instructions, level) => ({ effort: level, input: `${instructions}\n\nQuestion: ${input}` }),
  (input, instructions, level) => ({ preset: level, input: `${instructions}\n\nQuestion: ${input}` }),
];

export const perplexityEngine: Engine = {
  id: "perplexity",
  available: () => Boolean(process.env.PERPLEXITY_API_KEY),
  async ask(prompt, b) {
    const level = process.env.PERPLEXITY_PRESET || "fast";
    const started = Date.now();
    const headers = { Authorization: `Bearer ${process.env.PERPLEXITY_API_KEY}` };
    const order = working === null ? VARIANTS.map((_, i) => i) : [working, ...VARIANTS.map((_, i) => i).filter((i) => i !== working)];
    let res: AgentRes | null = null;
    let lastErr: unknown;
    for (const i of order) {
      try {
        res = await postJson<AgentRes>(URL, VARIANTS[i](prompt, answerStyle(b), level), headers, 120_000);
        working = i;
        break;
      } catch (e) {
        lastErr = e;
        // Only a rejected request shape (400/422) is worth another variant.
        if (!/ 4(00|22):/.test(String(e))) throw e;
      }
    }
    if (!res) throw lastErr;
    if (res.status && /fail|cancel/i.test(res.status)) throw new Error(`perplexity run ${res.status}`);

    const parts: string[] = [];
    const sources: { url: string; title?: string }[] = [];
    for (const it of res.output ?? []) {
      if (typeof it.text === "string" && it.type !== "search_results") parts.push(it.text);
      for (const c of it.content ?? []) {
        if (typeof c.text === "string") parts.push(c.text);
        for (const a of c.annotations ?? []) if (a.url) sources.push({ url: a.url, title: a.title });
      }
      for (const r of it.results ?? []) if (r.url) sources.push({ url: r.url, title: r.title });
    }
    const text = parts.join("\n").trim() || res.output_text || "";
    const seen = new Set<string>();
    const citations: Citation[] = sources
      .filter((s) => !seen.has(s.url) && (seen.add(s.url), true))
      .map((s) => ({ url: s.url, title: s.title, domain: domainOf(s.url) }));
    return { engine: "perplexity", model: `agent:${level}`, text, citations, latencyMs: Date.now() - started };
  },
};
