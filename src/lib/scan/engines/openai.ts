import { domainOf } from "../names";
import type { Citation } from "../types";
import { postJson } from "./http";
import { answerStyle } from "./style";
import type { Engine } from "./types";

// ChatGPT with web search on and the business's city as the user's location,
// so answers match what a local customer sees in the ChatGPT app.
type Annotation = { type: string; url?: string; title?: string };
type OutputItem = { type: string; content?: { type: string; text?: string; annotations?: Annotation[] }[] };

export const openaiEngine: Engine = {
  id: "chatgpt",
  available: () => Boolean(process.env.OPENAI_API_KEY),
  async ask(prompt, b) {
    const model = process.env.OPENAI_MODEL || "gpt-5-mini";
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
    return { engine: "chatgpt", model, text, citations, latencyMs: Date.now() - started };
  },
};
