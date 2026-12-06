import { domainOf } from "../names";
import type { Citation } from "../types";
import { postJson } from "./http";
import { answerStyle } from "./style";
import type { Engine } from "./types";

// Gemini grounded with Google Search (the same retrieval Google's AI uses).
type GeminiRes = {
  candidates?: {
    content?: { parts?: { text?: string }[] };
    groundingMetadata?: { groundingChunks?: { web?: { uri?: string; title?: string } }[] };
  }[];
};

// Google retires Gemini model ids often (2.5 Flash was shut down on 1 Dec 2026).
// Try the configured model, then current ones, and remember the first that exists.
const CANDIDATES = ["gemini-flash-lite-latest", "gemini-flash-latest", "gemini-3.5-flash", "gemini-3-flash", "gemini-3-flash-preview", "gemini-2.5-flash-lite"];
let workingModel: string | null = null;

export const geminiEngine: Engine = {
  id: "gemini",
  available: () => Boolean(process.env.GEMINI_API_KEY),
  async ask(prompt, b) {
    const started = Date.now();
    const list = [...new Set([workingModel, process.env.GEMINI_MODEL, ...CANDIDATES].filter((m): m is string => Boolean(m)))];
    let res: GeminiRes | null = null;
    let model = list[0];
    let lastErr: unknown;
    for (const m of list) {
      try {
        res = await postJson<GeminiRes>(
          `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`,
          {
            // Gemini has no location parameter; the instruction says where the user is.
            systemInstruction: { parts: [{ text: answerStyle(b) }] },
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            tools: [{ google_search: {} }],
          },
          { "x-goog-api-key": process.env.GEMINI_API_KEY! },
          120_000,
        );
        model = workingModel = m;
        break;
      } catch (e) {
        lastErr = e;
        if (!/ 404:/.test(String(e))) throw e; // only "model not found" moves on
      }
    }
    if (!res) throw lastErr;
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
