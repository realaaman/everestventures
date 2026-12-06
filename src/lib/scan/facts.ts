import "server-only";
import { aiConfigured, arr, obj, str } from "@/lib/sites/ai";
import { scanStructured as structured } from "./claude-model";
import { isGenericCategory } from "./prompts";
import { baseBusiness, type BusinessInput } from "./resolve";
import { scanWebsite } from "./website";

// Before anything is researched: read the business's own website and say back
// what it sells, who buys it and where those customers are. The owner checks
// and corrects this; only confirmed facts ever reach the question writer.

export type Facts = {
  name: string;
  website?: string;
  address?: string;
  /** What they sell, the way a customer would search for it. */
  category: string;
  description: string;
  audience: string;
  services: string[];
  /** null when we couldn't tell: the owner must choose. */
  reach: "local" | "online" | null;
  city: string;
  region: string;
  market: string;
  /** Short quotes from their site that back the facts up. */
  evidence: { quote: string; page: string }[];
  pagesRead: number;
  /** True when an AI read the site; false when the owner must fill things in. */
  read: boolean;
  siteError?: string;
};

const FACTS = obj({
  category: str('What they sell, as a customer would search for it: 1–5 words, e.g. "US address for non-residents", "emergency plumber", "vegan bakery". Never "business", "company" or "services".'),
  description: str('One or two plain sentences in the owner\'s voice ("We …"): what they offer and to whom. No marketing slogans.'),
  audience: str("Who their customers are, in a short phrase listing the main groups, e.g. \"Non-US founders, digital nomads and immigrants\"."),
  services: arr(
    str("A real thing customers buy from them, 2–5 words, e.g. \"LLC formation\", \"Teeth whitening\". Not a slogan, feature, benefit, persona or section heading."),
    "3–8 of their actual products or services, most important first",
  ),
  reach: {
    type: "string",
    enum: ["local", "online", "unsure"],
    description:
      "local = customers come in person or are served in one city or area (a dentist, a plumber, a café, a local law firm). online = customers anywhere sign up, order or are served remotely (a virtual address service, an online store, software, a national agency), even if the company lists an office. unsure = the site doesn't make it clear.",
  },
  city: str("For local businesses: the city they serve. Empty for online businesses or if unknown."),
  region: str("For local businesses: the state, province or country. Empty if unknown."),
  market: str('For online businesses: where their customers are, e.g. "Worldwide", "United States", "UK and Europe". Empty for local.'),
  evidence: arr(
    obj({ quote: str("A short exact phrase from the site (under 15 words)"), page: str("The page path it came from, e.g. /pricing") }),
    "2–4 quotes from the site that show what they sell and who it's for",
  ),
});

type Raw = { category: string; description: string; audience: string; services: string[]; reach: "local" | "online" | "unsure"; city: string; region: string; market: string; evidence: { quote: string; page: string }[] };

const timeout = <T,>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<never>((_, no) => setTimeout(() => no(new Error("timed out")), ms))]);

/** The website and listing, read and summarized. Calls onPage as each page is read. */
export async function readFacts(input: BusinessInput, onPage?: (path: string, title: string) => void): Promise<Facts> {
  const b = await baseBusiness(input);
  const site = input.website || b.website;
  const w = site ? await scanWebsite(site, 12, { deadlineMs: 22_000, onPage: (url, title) => onPage?.(pathOf(url), title) }).catch(() => null) : null;

  const fallback: Facts = {
    name: b.name,
    website: w?.origin ?? b.website,
    address: b.address,
    category: isGenericCategory(b.category) ? "" : b.category,
    description: "",
    audience: "",
    services: [],
    reach: null,
    city: b.city ?? "",
    region: b.region ?? "",
    market: "",
    evidence: [],
    pagesRead: w?.pages.length ?? 0,
    read: false,
    siteError: w?.error ?? (site ? undefined : "No website"),
  };
  if (!aiConfigured()) return fallback;

  const pages = (w?.pages ?? []).slice(0, 7);
  const material = [
    `Business name: ${b.name}`,
    b.category && !isGenericCategory(b.category) && `Google category: ${b.category}`,
    b.address && `Address on file (may just be an office): ${b.address}`,
    b.reviews?.length && `Customer reviews: ${b.reviews.slice(0, 5).map((r) => r.text.replace(/\s+/g, " ").slice(0, 260)).join(" / ")}`,
    ...pages.map((p, i) =>
      [
        `--- Page ${pathOf(p.url)}`,
        p.title && `Title: ${p.title}`,
        p.description && `Summary: ${p.description}`,
        p.h1.length && `Headings: ${p.h1.slice(0, 4).join(" | ")}`,
        `Text: ${p.text.slice(0, i === 0 ? 2200 : 900)}`,
      ].filter(Boolean).join("\n"),
    ),
  ].filter(Boolean).join("\n");
  if (!pages.length && !b.reviews?.length) return fallback;

  const ask = () =>
    timeout(
      structured<Raw>(
        `You read a business's own website (and Google listing, if any) and state plainly what it sells, who its customers are and where those customers are. The owner will check your answer, so be accurate and concrete. Use only what the material shows. Never confuse the people a site addresses (personas, countries) with services it sells. An office address does not make a business local: decide from how customers are served.`,
        material,
        FACTS,
        "low",
      ),
      35_000,
    );
  let raw: Raw | null = null;
  for (let attempt = 0; attempt < 2 && !raw; attempt++) {
    raw = await ask().catch((e) => {
      console.error(`fact reading failed (try ${attempt + 1})`, e);
      return null;
    });
  }
  if (!raw) return fallback;

  const cat = raw.category?.trim().replace(/[."]+$/, "") ?? "";
  const seen = new Set<string>();
  return {
    ...fallback,
    category: cat && !isGenericCategory(cat) && cat.length <= 60 ? cat.charAt(0).toUpperCase() + cat.slice(1) : fallback.category,
    description: raw.description?.trim().slice(0, 600) ?? "",
    audience: raw.audience?.trim().slice(0, 300) ?? "",
    services: (raw.services ?? [])
      .map((s) => s.trim().replace(/[.]+$/, ""))
      .filter((s) => s.length >= 3 && s.length <= 60 && !seen.has(s.toLowerCase()) && (seen.add(s.toLowerCase()), true))
      .slice(0, 8),
    reach: raw.reach === "local" || raw.reach === "online" ? raw.reach : null,
    city: raw.reach === "online" ? "" : raw.city?.trim() || fallback.city,
    region: raw.reach === "online" ? "" : raw.region?.trim() || fallback.region,
    market: raw.reach === "online" ? raw.market?.trim().slice(0, 60) || "Worldwide" : "",
    evidence: (raw.evidence ?? []).filter((e) => e.quote?.trim()).slice(0, 4).map((e) => ({ quote: e.quote.trim().slice(0, 140), page: e.page?.trim().slice(0, 60) || "/" })),
    read: true,
  };
}

function pathOf(url: string) {
  try {
    const u = new URL(url);
    return u.pathname || "/";
  } catch {
    return url;
  }
}

