import { domainOf } from "../names";
import type { Citation } from "../types";
import { postJson } from "./http";
import { answerStyle } from "./style";
import type { Engine } from "./types";

// ChatGPT with web search on and the business's city as the user's location,
// so answers match what a local customer sees in the ChatGPT app.
type Annotation = { type: string; url?: string; title?: string };
type OutputItem = { type: string; content?: { type: string; text?: string; annotations?: Annotation[] }[] };

// Cheapest model with web search by default (OPENAI_SCAN_MODEL overrides);
// if it errors or answers empty, the question goes to the full model
// (OPENAI_MODEL, default GPT-5 mini). After a hard failure the cheap model is
// skipped for the rest of this server instance.
const CHEAP = process.env.OPENAI_SCAN_MODEL || "gpt-5-nano";
const FULL = process.env.OPENAI_MODEL || "gpt-5-mini";
let cheapBroken = false;

export const openaiEngine: Engine = {
  id: "chatgpt",
  available: () => Boolean(process.env.OPENAI_API_KEY),
  async ask(prompt, b) {
    if (CHEAP !== FULL && !cheapBroken) {
      try {
        const a = await askOn(CHEAP, prompt, b);
        if (a.text.trim()) return a;
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        if (/ 400:| 404:/.test(msg)) cheapBroken = true;
        console.error(`ChatGPT on ${CHEAP} failed, using ${FULL}:`, msg.slice(0, 200));
      }
    }
    return askOn(FULL, prompt, b);
  },
};

async function askOn(model: string, prompt: string, b: Parameters<Engine["ask"]>[1]) {
    const started = Date.now();
    const res = await postJson<{ output?: OutputItem[] }>(
      "https://api.openai.com/v1/responses",
      {
        model,
        instructions: answerStyle(b),
        // Low reasoning effort: the app's quick answers, and ~2–3× faster per question.
        ...(/^(gpt-5|o\d)/.test(model) ? { reasoning: { effort: "low" } } : {}),
        input: prompt,
        tools: [
          {
            type: "web_search",
            user_location: { type: "approximate", city: b.city || undefined, region: b.region, country: b.country },
          },
        ],
      },
      { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
      120_000,
    );
    let text = "";
    const citations: Citation[] = [];
    for (const item of res.output ?? []) {
      if (item.type !== "message") continue;
      for (const c of item.content ?? []) {
        if (c.type !== "output_text") continue;
        text += c.text ?? "";
        for (const a of c.annotations ?? []) {
          if (a.type === "url_citation" && a.url) citations.push({ url: a.url, title: a.title, domain: domainOf(a.url) });
        }
      }
    }
    return { engine: "chatgpt" as const, model, text, citations, latencyMs: Date.now() - started };
}
