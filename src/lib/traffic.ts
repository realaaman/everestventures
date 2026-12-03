// Where a website visitor came from, worked out from the referrer and utm_source.
// AI assistants first: that is the traffic this product exists to grow.

const AI: [RegExp, string][] = [
  [/(^|\.)(chatgpt\.com|chat\.openai\.com|openai\.com)$/, "chatgpt"],
  [/(^|\.)perplexity\.ai$/, "perplexity"],
  [/(^|\.)(gemini\.google\.com|bard\.google\.com)$/, "gemini"],
  [/(^|\.)(copilot\.microsoft\.com|copilot\.cloud\.microsoft)$/, "copilot"],
  [/(^|\.)claude\.ai$/, "claude"],
  [/(^|\.)(grok\.com|x\.ai)$/, "grok"],
  [/(^|\.)meta\.ai$/, "meta-ai"],
  [/(^|\.)(chat\.deepseek\.com|deepseek\.com)$/, "deepseek"],
  [/(^|\.)you\.com$/, "you"],
  [/(^|\.)poe\.com$/, "poe"],
];
const SEARCH: [RegExp, string][] = [
  [/(^|\.)google\.[a-z.]+$/, "google"],
  [/(^|\.)bing\.com$/, "bing"],
  [/(^|\.)duckduckgo\.com$/, "duckduckgo"],
  [/(^|\.)search\.yahoo\.com$|(^|\.)yahoo\.[a-z.]+$/, "yahoo"],
  [/(^|\.)ecosia\.org$/, "ecosia"],
  [/(^|\.)search\.brave\.com$/, "brave"],
  [/(^|\.)yandex\.[a-z.]+$/, "yandex"],
  [/(^|\.)baidu\.com$/, "baidu"],
];
const SOCIAL: [RegExp, string][] = [
  [/(^|\.)(facebook\.com|fb\.com|fb\.me)$/, "facebook"],
  [/(^|\.)instagram\.com$/, "instagram"],
  [/(^|\.)(t\.co|twitter\.com|x\.com)$/, "x"],
  [/(^|\.)(linkedin\.com|lnkd\.in)$/, "linkedin"],
  [/(^|\.)tiktok\.com$/, "tiktok"],
  [/(^|\.)reddit\.com$/, "reddit"],
  [/(^|\.)(youtube\.com|youtu\.be)$/, "youtube"],
  [/(^|\.)pinterest\.[a-z.]+$/, "pinterest"],
  [/(^|\.)nextdoor\.com$/, "nextdoor"],
  [/(^|\.)yelp\.[a-z.]+$/, "yelp"],
];

const host = (v: string) => {
  try {
    return new URL(/^[a-z]+:\/\//i.test(v) ? v : `https://${v}`).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
};
const match = (h: string, list: [RegExp, string][]) => list.find(([re]) => re.test(h))?.[1];

/** "ai:chatgpt", "search:google", "social:facebook", "internal", "direct" or "other:<host>". */
export function classifySource(referrer: string | null | undefined, utmSource: string | null | undefined, ownHost: string | null): string {
  const u = (utmSource ?? "").trim().toLowerCase();
  if (u) {
    const ai = match(host(u), AI) ?? AI.find(([, name]) => u === name || u.startsWith(`${name}.`))?.[1];
    if (ai) return `ai:${ai}`;
  }
  const h = host(referrer ?? "");
  if (!h) return "direct";
  if (ownHost && (h === ownHost || h.endsWith(`.${ownHost}`))) return "internal";
  const ai = match(h, AI);
  if (ai) return `ai:${ai}`;
  const search = match(h, SEARCH);
  if (search) return `search:${search}`;
  const social = match(h, SOCIAL);
  if (social) return `social:${social}`;
  return `other:${h.slice(0, 30)}`;
}

export const isBot = (ua: string | null) => !ua || /bot|crawl|spider|slurp|preview|fetch|monitor|headless|lighthouse|python|curl|wget|httpclient|axios|node-fetch|go-http|java\//i.test(ua);

export const AI_LABELS: Record<string, string> = {
  chatgpt: "ChatGPT", perplexity: "Perplexity", gemini: "Gemini", copilot: "Copilot", claude: "Claude", grok: "Grok", "meta-ai": "Meta AI", deepseek: "DeepSeek", you: "You.com", poe: "Poe",
};

export type SourceGroup = "ai" | "search" | "social" | "direct" | "other";
export const groupOf = (source: string): SourceGroup | "internal" =>
  source === "direct" || source === "internal" ? source : ((source.split(":")[0] as SourceGroup) ?? "other");

export function sourceLabel(source: string) {
  const [g, name] = source.split(":");
  if (g === "ai") return AI_LABELS[name] ?? name;
  if (g === "direct") return "Direct / typed in";
  if (!name) return g;
  return name.replace(/^./, (c) => c.toUpperCase());
}

// ---- Summaries for the dashboard and the weekly email.

export type ViewRow = { day: string; property: "site" | "own"; source: string; path: string; views: number };
export type Week = { views: number; visits: number; ai: number; search: number; social: number; direct: number; other: number };
export type Traffic = {
  weeks: { end: string; views: number; ai: number }[]; // oldest first, 8 rolling weeks ending today
  thisWeek: Week;
  lastWeek: Week;
  aiBy: { name: string; label: string; views: number }[]; // this week
  sources: { source: string; label: string; views: number }[]; // this week, visits only
  pages: { path: string; views: number }[]; // this week
  properties: ("site" | "own")[];
};

const emptyWeek = (): Week => ({ views: 0, visits: 0, ai: 0, search: 0, social: 0, direct: 0, other: 0 });
const dayMs = 86_400_000;

/** `today` is a YYYY-MM-DD (UTC) date: weeks are the 7 days ending on it, then the 7 before, … */
export function summarizeTraffic(rows: ViewRow[], today: string): Traffic {
  const t0 = Date.parse(`${today}T00:00:00Z`);
  const weekOf = (day: string) => Math.floor((t0 - Date.parse(`${day}T00:00:00Z`)) / (7 * dayMs));
  const weeks = Array.from({ length: 8 }, (_, i) => ({ end: new Date(t0 - (7 - i) * 7 * dayMs).toISOString().slice(0, 10), views: 0, ai: 0 }));
  const thisWeek = emptyWeek();
  const lastWeek = emptyWeek();
  const ai = new Map<string, number>();
  const src = new Map<string, number>();
  const pages = new Map<string, number>();
  const props = new Set<"site" | "own">();
  for (const r of rows) {
    const w = weekOf(r.day);
    if (w < 0 || w > 7) continue;
    props.add(r.property);
    const g = groupOf(r.source);
    const slot = weeks[7 - w];
    slot.views += r.views;
    if (g === "ai") slot.ai += r.views;
    if (w > 1) continue;
    const wk = w === 0 ? thisWeek : lastWeek;
    wk.views += r.views;
    if (g !== "internal") {
      wk.visits += r.views;
      wk[g] += r.views;
    }
    if (w !== 0) continue;
    pages.set(r.path, (pages.get(r.path) ?? 0) + r.views);
    if (g === "internal") continue;
    src.set(r.source, (src.get(r.source) ?? 0) + r.views);
    if (g === "ai") {
      const name = r.source.split(":")[1];
      ai.set(name, (ai.get(name) ?? 0) + r.views);
    }
  }
  const top = <K,>(m: Map<K, number>, n: number) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
  return {
    weeks,
    thisWeek,
    lastWeek,
    aiBy: top(ai, 8).map(([name, views]) => ({ name, label: AI_LABELS[name] ?? name, views })),
    sources: top(src, 8).map(([source, views]) => ({ source, label: sourceLabel(source), views })),
    pages: top(pages, 5).map(([path, views]) => ({ path, views })),
    properties: [...props],
  };
}
