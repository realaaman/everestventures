import { domainOf } from "../names";
import type { Citation } from "../types";
import { postJson } from "./http";
import { answerStyle } from "./style";
import type { Engine } from "./types";

// Grok through xAI's Responses API with its web_search tool.
// Response shape mirrors OpenAI's (message → output_text with url_citation
// annotations); we also accept a top-level `citations` list of URLs.
type Annotation = { type?: string; url?: string; title?: string };
type OutputItem = { type?: string; content?: { type?: string; text?: string; annotations?: Annotation[] }[] };
type XaiRes = { output?: OutputItem[]; citations?: (string | { url?: string; title?: string })[] };

export const grokEngine: Engine = {
  id: "grok",
  available: () => Boolean(process.env.XAI_API_KEY),
  async ask(prompt, b) {
    const model = process.env.GROK_MODEL || "grok-4.7";
    const started = Date.now();
    const res = await postJson<XaiRes>(
      "https://api.x.ai/v1/responses",
      {
        model,
        input: [
          { role: "system", content: answerStyle(b) },
          { role: "user", content: prompt },
        ],
        tools: [{ type: "web_search" }],
      },
      { Authorization: `Bearer ${process.env.XAI_API_KEY}` },
      150_000,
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
    if (!citations.length) {
      for (const c of res.citations ?? []) {
        const url = typeof c === "string" ? c : c.url;
        if (url) citations.push({ url, title: typeof c === "string" ? undefined : c.title, domain: domainOf(url) });
      }
    }
    return { engine: "grok", model, text, citations, latencyMs: Date.now() - started };
  },
};
