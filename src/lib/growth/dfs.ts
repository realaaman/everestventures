import "server-only";
import { dfsAuth } from "@/lib/scan/engines/google-aio";
import { postJson } from "@/lib/scan/engines/http";

// DataForSEO calls for the growth tools (keyword data, rankings, Google results).
// Responses are read defensively: anything missing becomes null, never a crash.

export const dfsConfigured = () => Boolean(process.env.DATAFORSEO_LOGIN && process.env.DATAFORSEO_PASSWORD);

type Task<T> = { status_code?: number; status_message?: string; result?: T[] | null };
type Res<T> = { status_code?: number; status_message?: string; tasks?: Task<T>[] };

export async function dfs<T>(path: string, task: Record<string, unknown>): Promise<T | null> {
  const r = await postJson<Res<T>>(`https://api.dataforseo.com/v3/${path}`, [task], { Authorization: dfsAuth() }, 60_000, 2);
  const t = r.tasks?.[0];
  if (!t || (t.status_code && t.status_code >= 40000)) {
    if (t?.status_code === 40102) return null; // no results
    throw new Error(`DataForSEO ${path}: ${t?.status_code} ${t?.status_message ?? r.status_message}`);
  }
  return t.result?.[0] ?? null;
}

const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const s = (v: unknown) => (typeof v === "string" ? v : null);

export type KeywordRow = { keyword: string; volume: number | null; cpc: number | null; competition: string | null; difficulty: number | null; intent: string | null };

type LabsKeywordItem = {
  keyword?: string;
  keyword_data?: LabsKeywordItem;
  keyword_info?: { search_volume?: number; cpc?: number; competition_level?: string; competition?: number };
  keyword_properties?: { keyword_difficulty?: number };
  search_intent_info?: { main_intent?: string };
};

export function keywordRow(i: LabsKeywordItem): KeywordRow | null {
  const k = i.keyword_data ?? i;
  const keyword = s(k.keyword);
  if (!keyword) return null;
  return {
    keyword,
    volume: n(k.keyword_info?.search_volume),
    cpc: n(k.keyword_info?.cpc),
    competition: s(k.keyword_info?.competition_level) ?? (n(k.keyword_info?.competition) !== null ? (k.keyword_info!.competition! > 0.66 ? "HIGH" : k.keyword_info!.competition! > 0.33 ? "MEDIUM" : "LOW") : null),
    difficulty: n(k.keyword_properties?.keyword_difficulty),
    intent: s(k.search_intent_info?.main_intent),
  };
}

/** Keyword ideas around seed phrases, with search volume, CPC and difficulty. */
export async function keywordIdeas(seeds: string[], country: string, limit: number) {
  const r = await dfs<{ items?: LabsKeywordItem[] }>("dataforseo_labs/google/keyword_ideas/live", {
    keywords: seeds.slice(0, 20),
    location_name: country,
    language_code: "en",
    limit: Math.min(1000, limit),
    include_serp_info: false,
    order_by: ["keyword_info.search_volume,desc"],
  });
  return (r?.items ?? []).map(keywordRow).filter((x): x is KeywordRow => Boolean(x));
}

export type Ranked = KeywordRow & { position: number | null; url: string | null };

/** Keywords a domain ranks for on Google, best positions first. */
export async function rankedKeywords(domain: string, country: string, limit: number): Promise<Ranked[]> {
  type Item = LabsKeywordItem & { ranked_serp_element?: { serp_item?: { rank_absolute?: number; rank_group?: number; url?: string } } };
  const r = await dfs<{ items?: Item[] }>("dataforseo_labs/google/ranked_keywords/live", {
    target: domain,
    location_name: country,
    language_code: "en",
    limit: Math.min(1000, limit),
    order_by: ["keyword_data.keyword_info.search_volume,desc"],
  });
  return (r?.items ?? [])
    .map((i) => {
      const row = keywordRow(i);
      if (!row) return null;
      const el = i.ranked_serp_element?.serp_item;
      return { ...row, position: n(el?.rank_absolute) ?? n(el?.rank_group), url: s(el?.url) };
    })
    .filter((x): x is Ranked => Boolean(x));
}

export type SerpResult = { domain: string; url: string; title: string; description: string; position: number };

/** Google's organic results for a search. */
export async function organic(keyword: string, where: Record<string, unknown>, depth = 20): Promise<SerpResult[]> {
  type Item = { type?: string; domain?: string; url?: string; title?: string; description?: string; rank_absolute?: number };
  const r = await dfs<{ items?: Item[] }>("serp/google/organic/live/advanced", { keyword, language_code: "en", depth, ...where });
  return (r?.items ?? [])
    .filter((i) => i.type === "organic" && i.domain && i.url)
    .map((i) => ({ domain: i.domain!.replace(/^www\./, ""), url: i.url!, title: i.title ?? "", description: i.description ?? "", position: i.rank_absolute ?? 0 }));
}
