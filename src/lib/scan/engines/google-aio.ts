import { domainOf } from "../names";
import type { Citation } from "../types";
import { postJson } from "./http";
import type { Engine } from "./types";

// Google AI Overviews have no official API. DataForSEO returns the live Google
// results page for a location, including the AI Overview when Google shows one.
export type AioItem = {
  type?: string;
  text?: string;
  markdown?: string;
  items?: AioItem[];
  references?: { url?: string; title?: string; domain?: string }[];
};
export type DfsRes = { tasks?: { status_code?: number; status_message?: string; result?: { items?: AioItem[] }[] }[] };

export function collectText(item: AioItem): string {
  if (item.markdown) return item.markdown;
  return [item.text ?? "", ...(item.items ?? []).map(collectText)].filter(Boolean).join("\n");
}
export function collectRefs(item: AioItem): Citation[] {
  const own = (item.references ?? [])
    .filter((r) => r.url)
    .map((r) => ({ url: r.url!, title: r.title, domain: (r.domain ?? domainOf(r.url!)).replace(/^www\./, "") }));
  return [...own, ...(item.items ?? []).flatMap(collectRefs)];
}

export const dfsAuth = () => `Basic ${Buffer.from(`${process.env.DATAFORSEO_LOGIN}:${process.env.DATAFORSEO_PASSWORD}`).toString("base64")}`;
export const dfsLocation = (b: { lat?: number; lng?: number; searchCountry?: string }) =>
  b.lat !== undefined && b.lng !== undefined ? { location_coordinate: `${b.lat},${b.lng}` } : { location_name: b.searchCountry ?? "United States" };

export const googleAioEngine: Engine = {
  id: "google_aio",
  available: () => Boolean(process.env.DATAFORSEO_LOGIN && process.env.DATAFORSEO_PASSWORD),
  async ask(prompt, b) {
    const started = Date.now();
    const task = { keyword: prompt, language_code: b.languageCode ?? "en", device: "mobile", load_async_ai_overview: true, ...dfsLocation(b) };

    const res = await postJson<DfsRes>(
      "https://api.dataforseo.com/v3/serp/google/organic/live/advanced",
      [task],
      { Authorization: dfsAuth() },
      120_000,
    );
    const t = res.tasks?.[0];
    if (t?.status_code && t.status_code >= 40000) throw new Error(`DataForSEO: ${t.status_message}`);
    const aio = (t?.result?.[0]?.items ?? []).find((i) => i.type === "ai_overview");
    if (!aio) {
      return { engine: "google_aio", model: "google-serp", text: "", citations: [], noAnswer: true, latencyMs: Date.now() - started };
    }
    return {
      engine: "google_aio",
      model: "google-serp",
      text: collectText(aio),
      citations: collectRefs(aio),
      latencyMs: Date.now() - started,
    };
  },
};
