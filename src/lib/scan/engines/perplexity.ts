import { domainOf } from "../names";
import type { Citation } from "../types";
import { postJson } from "./http";
import { answerStyle } from "./style";
import type { Engine } from "./types";

type PplxRes = {
  choices?: { message?: { content?: string } }[];
  citations?: string[];
  search_results?: { url: string; title?: string }[];
};

export const perplexityEngine: Engine = {
  id: "perplexity",
  available: () => Boolean(process.env.PERPLEXITY_API_KEY),
  async ask(prompt, b) {
    const model = process.env.PERPLEXITY_MODEL || "sonar";
    const started = Date.now();
    const res = await postJson<PplxRes>(
      "https://api.perplexity.ai/chat/completions",
      {
        model,
        messages: [
          { role: "system", content: answerStyle(b) },
          { role: "user", content: prompt },
        ],
        ...(b.lat !== undefined && b.lng !== undefined
          ? { web_search_options: { user_location: { latitude: b.lat, longitude: b.lng, country: b.country } } }
          : {}),
      },
      { Authorization: `Bearer ${process.env.PERPLEXITY_API_KEY}` },
      120_000,
    );
    const text = res.choices?.[0]?.message?.content ?? "";
    const results = res.search_results?.length
      ? res.search_results
      : (res.citations ?? []).map((url) => ({ url, title: undefined }));
    const citations: Citation[] = results.map((r) => ({ url: r.url, title: r.title, domain: domainOf(r.url) }));
    return { engine: "perplexity", model, text, citations, latencyMs: Date.now() - started };
  },
};
