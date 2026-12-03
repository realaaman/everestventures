import { domainOf } from "../names";
import type { Citation } from "../types";
import { postJson } from "./http";
import type { Engine } from "./types";

// Gemini grounded with Google Search (the same retrieval Google's AI uses).
type GeminiRes = {
  candidates?: {
    content?: { parts?: { text?: string }[] };
    groundingMetadata?: { groundingChunks?: { web?: { uri?: string; title?: string } }[] };
  }[];
};

export const geminiEngine: Engine = {
  id: "gemini",
  available: () => Boolean(process.env.GEMINI_API_KEY),
  async ask(prompt, b) {
    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    const started = Date.now();
    const res = await postJson<GeminiRes>(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        // Gemini has no location parameter; tell it where the user is, as the app would.
        systemInstruction: { parts: [{ text: `The user is located in ${b.city}${b.region ? `, ${b.region}` : ""}, ${b.country}.` }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        tools: [{ google_search: {} }],
      },
      { "x-goog-api-key": process.env.GEMINI_API_KEY! },
      120_000,
    );
    const cand = res.candidates?.[0];
    const text = (cand?.content?.parts ?? []).map((p) => p.text ?? "").join("");
    const citations: Citation[] = (cand?.groundingMetadata?.groundingChunks ?? [])
      .map((c) => c.web)
      .filter((w): w is { uri: string; title?: string } => Boolean(w?.uri))
      // Grounding links are Google redirect URLs; the title carries the real domain.
      .map((w) => ({ url: w.uri, title: w.title, domain: (w.title && /\./.test(w.title) ? w.title : domainOf(w.uri)).toLowerCase().replace(/^www\./, "") }));
    return { engine: "gemini", model, text, citations, latencyMs: Date.now() - started };
  },
};
