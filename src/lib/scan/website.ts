import "server-only";
import * as cheerio from "cheerio";
import robotsParser from "robots-parser";

// Reads a business's own website, politely: identifies itself, obeys
// robots.txt, reads only a handful of the most useful pages, and stops early.
// Also reports whether AI search crawlers are allowed in (a common hidden fix).

export const USER_AGENT = "VisibloomBot/1.0 (+https://visibloom.com/bot)";

// AI and search crawlers we check robots.txt for.
export const AI_BOTS = ["OAI-SearchBot", "GPTBot", "ChatGPT-User", "PerplexityBot", "Google-Extended", "Googlebot", "Bingbot", "ClaudeBot"];

export type CrawledPage = { url: string; title: string; text: string; hasSchema: boolean; schemaTypes: string[] };

export type WebsiteScan = {
  origin: string;
  pages: CrawledPage[];
  blockedBots: string[];          // AI/search crawlers robots.txt shuts out
  services: string[];             // guessed from headings / menus
  businessName?: string;          // from schema.org or the title
  error?: string;
};

const PRIORITY = /service|treatment|menu|about|faq|pricing|price|contact|location|team|reviews?/i;

async function get(url: string, timeoutMs = 10_000) {
  const res = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "text/html,text/plain" },
    redirect: "follow",
    signal: AbortSignal.timeout(timeoutMs),
  });
  return res;
}

function parsePage(url: string, html: string): CrawledPage & { links: string[]; headings: string[]; schemaName?: string } {
  const $ = cheerio.load(html);
  const schemaTypes: string[] = [];
  let schemaName: string | undefined;
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const data = JSON.parse($(el).text());
      for (const node of [data, ...(Array.isArray(data) ? data : data["@graph"] ?? [])].flat()) {
        if (node && typeof node === "object" && node["@type"]) {
          schemaTypes.push(...[node["@type"]].flat().map(String));
          if (!schemaName && typeof node.name === "string" && /Business|Dentist|Restaurant|Store|Service|Organization/i.test(String(node["@type"]))) {
            schemaName = node.name;
          }
        }
      }
    } catch {
      /* invalid JSON-LD is itself a finding, but not fatal */
    }
  });
  $("script,style,noscript,svg,iframe").remove();
  const title = $("title").first().text().trim();
  const headings = $("h1,h2,h3").map((_, el) => $(el).text().replace(/\s+/g, " ").trim()).get().filter(Boolean);
  const text = $("body").text().replace(/\s+/g, " ").trim().slice(0, 20_000);
  const links = $("a[href]")
    .map((_, el) => {
      try {
        return new URL($(el).attr("href")!, url).toString().split("#")[0];
      } catch {
        return null;
      }
    })
    .get()
    .filter(Boolean) as string[];
  return { url, title, text, hasSchema: schemaTypes.length > 0, schemaTypes, links, headings, schemaName };
}

export async function scanWebsite(website: string, maxPages = 6): Promise<WebsiteScan> {
  let origin: string;
  try {
    origin = new URL(website.startsWith("http") ? website : `https://${website}`).origin;
  } catch {
    return { origin: website, pages: [], blockedBots: [], services: [], error: "Not a valid web address" };
  }

  // robots.txt: obey it for ourselves, and report which AI bots it blocks.
  let robots: ReturnType<typeof robotsParser> | null = null;
  try {
    const r = await get(`${origin}/robots.txt`, 6000);
    if (r.ok) robots = robotsParser(`${origin}/robots.txt`, await r.text());
  } catch {
    robots = null;
  }
  const blockedBots = robots ? AI_BOTS.filter((bot) => robots!.isDisallowed(`${origin}/`, bot)) : [];
  const allowed = (u: string) => !robots || robots.isAllowed(u, USER_AGENT) !== false;

  const pages: CrawledPage[] = [];
  const headings: string[] = [];
  let businessName: string | undefined;
  const queue = [`${origin}/`];
  const seen = new Set<string>();

  while (queue.length && pages.length < maxPages) {
    const url = queue.shift()!;
    if (seen.has(url) || !allowed(url)) continue;
    seen.add(url);
    try {
      const res = await get(url);
      if (!res.ok || !(res.headers.get("content-type") ?? "").includes("html")) continue;
      const parsed = parsePage(url, await res.text());
      pages.push({ url, title: parsed.title, text: parsed.text, hasSchema: parsed.hasSchema, schemaTypes: parsed.schemaTypes });
      headings.push(...parsed.headings);
      businessName ??= parsed.schemaName;
      // Same-site links, most useful pages first.
      const next = parsed.links
        .filter((l) => l.startsWith(origin) && !seen.has(l) && !/\.(pdf|jpg|png|gif|zip|webp)$/i.test(l))
        .sort((a, b) => Number(PRIORITY.test(b)) - Number(PRIORITY.test(a)));
      for (const l of next) if (!queue.includes(l)) queue.push(l);
    } catch {
      /* skip unreachable pages */
    }
  }

  if (!pages.length) {
    return { origin, pages, blockedBots, services: [], error: "We couldn't read this website (it may block automated visitors or need JavaScript)." };
  }

  // Service guesses: short headings that read like offerings.
  const services = [...new Set(headings)]
    .filter((h) => h.length >= 4 && h.length <= 40 && h.split(" ").length <= 5)
    .filter((h) => !/welcome|about|contact|home|menu|faq|review|testimonial|team|blog|news|call|book|hours|location|why|our story/i.test(h))
    // Bare section labels ("Services", "Our services", "What we do") aren't services.
    .filter((h) => !/^(our |all |more |view |see )?(services|treatments|specialties|solutions|products|offerings|what we (do|offer)|patient (info|resources)|resources|gallery|careers|specials|offers)$/i.test(h.trim()))
    .slice(0, 8);

  return { origin, pages, blockedBots, services, businessName: businessName ?? pages[0]?.title.split(/[|–—-]/)[0].trim() };
}
