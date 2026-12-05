import "server-only";
import { COUNTRY_CODES } from "@/lib/geo/config";
import { arr, obj, str, structured } from "@/lib/sites/ai";
import { factSheet } from "@/lib/sites/facts";
import { scanWebsite } from "@/lib/scan/website";
import { isSafeHost } from "@/lib/geo/safe-url";
import type { Business } from "@/lib/scan/types";
import { dfsConfigured, keywordIdeas, rankedKeywords, type KeywordRow, type Ranked } from "./dfs";

// Keyword research and content gap analysis for a business.

export const bareDomain = (u: string | null | undefined) =>
  (u ?? "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/[/?#].*$/, "") || null;

export function countryName(b: Business) {
  if (b.searchCountry) return b.searchCountry;
  return Object.entries(COUNTRY_CODES).find(([, code]) => code === b.country)?.[0] ?? "United States";
}

export type KeywordResult = { seed: string; source: "search-data" | "ai"; rows: KeywordRow[] };

/** Keyword ideas with real search volumes (DataForSEO), or AI ideas without numbers when that isn't set up. */
export async function researchKeywords(b: Business, seed: string, rows: number): Promise<KeywordResult> {
  const local = b.city && b.reach !== "online" ? ` ${b.city}` : "";
  const seeds = [...new Set([seed, `${b.category}${local}`, ...(b.services ?? []).slice(0, 3).map((s) => `${s}${local}`)].map((x) => x.trim().toLowerCase()).filter((x) => x.length > 2))].slice(0, 5);
  if (dfsConfigured()) {
    const found = await keywordIdeas(seeds, countryName(b), rows).catch((e) => (console.error("keyword ideas failed", e), null));
    if (found?.length) return { seed, source: "search-data", rows: found.slice(0, rows) };
  }
  const out = await structured<{ keywords: { keyword: string; intent: string }[] }>(
    `You do keyword research for a business's website. List the searches real customers type into Google for what this business offers${local ? " in its area" : ""}: services, problems, prices, comparisons and "near me" style searches. Natural phrasing, lowercase, no brand names. Mark each as informational, commercial, transactional or navigational.`,
    `${factSheet(b)}\n\nStart from: "${seed}"`,
    obj({ keywords: arr(obj({ keyword: str("The search"), intent: str("informational | commercial | transactional | navigational") }), `${Math.min(rows, 60)} searches`) }),
    "low",
  );
  return { seed, source: "ai", rows: out.keywords.slice(0, rows).map((k) => ({ keyword: k.keyword, volume: null, cpc: null, competition: null, difficulty: null, intent: k.intent })) };
}

export type Gap = { keyword: string; volume: number | null; difficulty: number | null; competitors: { domain: string; position: number | null }[]; yourPosition: number | null };
export type GapResult = { source: "search-data" | "ai"; you: string; competitors: string[]; gaps: Gap[]; topics?: { topic: string; why: string; competitors: string[] }[] };

/** What competitors rank for (or write about) that the business doesn't. */
export async function contentGaps(b: Business, extra: string[]): Promise<GapResult> {
  const you = bareDomain(b.website ?? b.site?.origin);
  if (!you) throw new Error("Add your website to this business first, so we can compare it.");
  const rivals = [...new Set([...extra.map(bareDomain), ...(b.competitors ?? []).map((c) => bareDomain(c.website))].filter((d): d is string => Boolean(d) && d !== you))].slice(0, 3);
  if (!rivals.length) throw new Error("Add at least one competitor's website to compare with.");
  const country = countryName(b);

  if (dfsConfigured()) {
    try {
      const [mine, ...theirs] = await Promise.all([rankedKeywords(you, country, 500), ...rivals.map((d) => rankedKeywords(d, country, 300))]);
      const myPos = new Map(mine.map((k) => [k.keyword, k.position]));
      const map = new Map<string, Gap>();
      theirs.forEach((list: Ranked[], i) => {
        for (const k of list) {
          if (k.position === null || k.position > 20) continue;
          const mp = myPos.get(k.keyword) ?? null;
          if (mp !== null && mp <= 20) continue;
          const g = map.get(k.keyword) ?? { keyword: k.keyword, volume: k.volume, difficulty: k.difficulty, competitors: [], yourPosition: mp };
          g.competitors.push({ domain: rivals[i], position: k.position });
          map.set(k.keyword, g);
        }
      });
      const gaps = [...map.values()].sort((a, c) => c.competitors.length - a.competitors.length || (c.volume ?? 0) - (a.volume ?? 0)).slice(0, 80);
      if (gaps.length || mine.length) return { source: "search-data", you, competitors: rivals, gaps };
    } catch (e) {
      console.error("content gap: search data failed", e);
    }
  }

  // Without search data: compare what each site actually covers.
  const read = async (d: string) => ((await isSafeHost(d)) ? scanWebsite(d, 6, { deadlineMs: 20_000 }).catch(() => null) : null);
  const [mineSite, ...theirSites] = await Promise.all([read(you), ...rivals.map(read)]);
  const outline = (d: string, s: Awaited<ReturnType<typeof read>>) =>
    `## ${d}\n${(s?.pages ?? []).map((p) => `- ${p.title} | ${p.h1.join(" / ")} | ${p.text.slice(0, 300).replace(/\s+/g, " ")}`).join("\n") || "(couldn't read this site)"}`;
  const out = await structured<{ topics: { topic: string; why: string; competitors: string[] }[] }>(
    "You compare a business's website with its competitors' and list the topics and services competitors cover that the business's site doesn't, which customers search for. Only list gaps you can see in the pages given. Each topic is a page the business could write. Name which competitor domains cover it.",
    `${factSheet(b)}\n\nTHE BUSINESS'S SITE\n${outline(you, mineSite)}\n\nCOMPETITORS\n${rivals.map((d, i) => outline(d, theirSites[i])).join("\n\n")}`,
    obj({ topics: arr(obj({ topic: str("A page topic, as a customer would search it"), why: str("One sentence: what competitors have and why it matters"), competitors: arr(str("competitor domain"), "domains that cover it") }), "Up to 20 gaps") }),
    "medium",
  );
  return { source: "ai", you, competitors: rivals, gaps: [], topics: out.topics.slice(0, 20) };
}
