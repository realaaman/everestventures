import type { Engine } from "./types";
import { postJson } from "./http";
import { collectRefs, collectText, dfsAuth, dfsLocation, type AioItem, type DfsRes } from "./google-aio";

// Google AI Mode (the chat-style "AI Mode" tab), through DataForSEO's live AI
// Mode results. Same credentials as AI Overviews.
export const googleAiModeEngine: Engine = {
  id: "google_ai_mode",
  available: () => Boolean(process.env.DATAFORSEO_LOGIN && process.env.DATAFORSEO_PASSWORD),
  async ask(prompt, b) {
    const started = Date.now();
    const res = await postJson<DfsRes>(
      "https://api.dataforseo.com/v3/serp/google/ai_mode/live/advanced",
      [{ keyword: prompt, language_code: b.languageCode ?? "en", device: "mobile", ...dfsLocation(b) }],
      { Authorization: dfsAuth() },
      120_000,
    );
    const t = res.tasks?.[0];
    if (t?.status_code && t.status_code >= 40000) throw new Error(`DataForSEO: ${t.status_message}`);
    const items: AioItem[] = t?.result?.[0]?.items ?? [];
    const text = items.map(collectText).filter(Boolean).join("\n\n");
    if (!text.trim()) {
      return { engine: "google_ai_mode", model: "google-ai-mode", text: "", citations: [], noAnswer: true, latencyMs: Date.now() - started };
    }
    return { engine: "google_ai_mode", model: "google-ai-mode", text, citations: items.flatMap(collectRefs), latencyMs: Date.now() - started };
  },
};
