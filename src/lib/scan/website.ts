import "server-only";
import * as cheerio from "cheerio";
import robotsParser from "robots-parser";
import type { CheckId, SiteCheck } from "./types";

// Reads a business's own website the way an AI crawler would: identifies
// itself, obeys robots.txt, reads the most useful pages (sitemap + links),
// and audits everything that decides whether AI can understand and quote it.

export const USER_AGENT = "Mozilla/5.0 (compatible; VisibloomBot/1.0; +https://www.visibloom.ai/bot)";

// AI and search crawlers we check robots.txt for.
export const AI_BOTS = ["OAI-SearchBot", "GPTBot", "ChatGPT-User", "PerplexityBot", "Google-Extended", "Googlebot", "Bingbot", "ClaudeBot"];

export type SiteIdentity = {
  name?: string;
  phone?: string;
  street?: string;
  city?: string;
  region?: string;
  postalCode?: string;
  country?: string;
  category?: string;            // from schema @type, e.g. "RealEstateAgent" → "Real estate agent"
  description?: string;
};

export type PageAudit = {
  url: string;
  title: string;
  description: string;
  h1: string[];
  words: number;
  schemaTypes: string[];
  imagesNoAlt: number;
  images: number;
  hasViewport: boolean;
  canonical?: string;
  hasOg: boolean;
  hasFaq: boolean;
  hasTelLink: boolean;
};

export type WebsiteScan = {
  origin: string;
  pages: (PageAudit & { text: string })[];
  blockedBots: string[];
  services: string[];
  businessName?: string;
  identity: SiteIdentity;
  checks: SiteCheck[];
  error?: string;
};

const PRIORITY = /service|treatment|menu|about|faq|pricing|price|cost|contact|location|area|team|reviews?|testimonial/i;
const SKIP = /\.(pdf|jpe?g|png|gif|zip|webp|svg|mp4|mp3|docx?|xlsx?)$|\/(wp-admin|wp-login|cart|checkout|account|login|tag|author|feed)\b|\?/i;

async function get(url: string, timeoutMs = 10_000) {
  return fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "text/html,application/xhtml+xml,text/plain,application/xml;q=0.9,*/*;q=0.8", "Accept-Language": "en-US,en;q=0.9" },
    redirect: "follow",
    signal: AbortSignal.timeout(timeoutMs),
  });
}

const PHONE = /(?:\+?1[\s.-]?)?\(?\b([2-9]\d{2})\)?[\s.-]?(\d{3})[\s.-]?(\d{4})\b/;
export const phoneDigits = (s?: string) => (s ? s.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "") : "");

function humanType(t: string) {
  const s = t.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const GENERIC_TYPES = /^(Service|ProfessionalService|Organization|LocalBusiness|WebSite|WebPage|BreadcrumbList|ImageObject|Person|ListItem|SiteNavigationElement|SearchAction|ReadAction|EntryPoint|Place|PostalAddress|GeoCoordinates|ContactPoint|Offer|AggregateRating|Review|Rating|OpeningHoursSpecification|CollectionPage|ItemList|Article|BlogPosting|FAQPage|Question|Answer|VideoObject|Thing)$/;

type Node = Record<string, unknown>;
function nodesOf(data: unknown): Node[] {
  const out: Node[] = [];
  const walk = (x: unknown) => {
    if (Array.isArray(x)) return x.forEach(walk);
    if (x && typeof x === "object") {
      const n = x as Node;
      if (n["@type"]) out.push(n);
      if (n["@graph"]) walk(n["@graph"]);
    }
  };
  walk(data);
  return out;
}

/** Parse one HTML page: audit facts + identity clues + links. Exported for tests. */
export function parsePage(url: string, html: string) {
  const $ = cheerio.load(html);
  const schemaTypes: string[] = [];
  const identity: SiteIdentity = {};
  let schemaComplete = 0;
  let hasFaq = false;
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      for (const node of nodesOf(JSON.parse($(el).text()))) {
        const types = [node["@type"]].flat().map(String);
        schemaTypes.push(...types);
        if (types.includes("FAQPage")) hasFaq = true;
        const isBiz = types.some((t) => /Business|Organization|Agent|Store|Restaurant|Dentist|Service|Clinic|Physician|Attorney|Contractor|Plumber|Electrician|Salon|Spa|Shop|Agency|Office|Center|Studio/i.test(t));
        if (!isBiz) continue;
        if (typeof node.name === "string") identity.name ??= node.name.trim();
        if (typeof node.telephone === "string") identity.phone ??= node.telephone;
        if (typeof node.description === "string") identity.description ??= node.description.slice(0, 300);
        const specific = types.find((t) => !GENERIC_TYPES.test(t));
        if (specific) identity.category ??= humanType(specific);
        const a = (Array.isArray(node.address) ? node.address[0] : node.address) as Node | string | undefined;
        if (a && typeof a === "object") {
          identity.street ??= (a.streetAddress as string) || undefined;
          identity.city ??= (a.addressLocality as string) || undefined;
          identity.region ??= (a.addressRegion as string) || undefined;
          identity.postalCode ??= (a.postalCode as string) || undefined;
          const c = a.addressCountry;
          identity.country ??= typeof c === "string" ? c : typeof c === "object" && c ? ((c as Node).name as string) : undefined;
        }
        schemaComplete = Math.max(
          schemaComplete,
          ["name", "address", "telephone", "openingHoursSpecification", "url", "geo", "aggregateRating", "sameAs"].filter(
            (k) => node[k] !== undefined || (k === "openingHoursSpecification" && node.openingHours !== undefined),
          ).length,
        );
      }
    } catch {
      /* invalid JSON-LD: ignored here */
    }
  });

  const title = $("title").first().text().replace(/\s+/g, " ").trim();
  const description = ($('meta[name="description"]').attr("content") ?? "").trim();
  const hasViewport = $('meta[name="viewport"]').length > 0;
  const canonical = $('link[rel="canonical"]').attr("href");
  const hasOg = $('meta[property="og:title"]').length > 0;
  const ogSite = $('meta[property="og:site_name"]').attr("content")?.trim();
  const tel = $('a[href^="tel:"]').first().attr("href")?.replace(/^tel:/, "");
  const images = $("img").length;
  const imagesNoAlt = $("img").filter((_, el) => !($(el).attr("alt") ?? "").trim()).length;
  const scripts = $("script[src]").length;

  $("script,style,noscript,svg,iframe,template").remove();
  const h1 = $("h1").map((_, el) => $(el).text().replace(/\s+/g, " ").trim()).get().filter(Boolean);
  const headings = $("h1,h2,h3").map((_, el) => $(el).text().replace(/\s+/g, " ").trim()).get().filter(Boolean);
  const text = $("body").text().replace(/\s+/g, " ").trim().slice(0, 30_000);
  const words = text ? text.split(" ").length : 0;
  if (!hasFaq) hasFaq = headings.some((h) => /\bfaqs?\b|frequently asked|questions/i.test(h)) && (text.match(/\?/g) ?? []).length >= 3;

  identity.name ??= ogSite;
  // An address written on the page: "Austin, TX 78701".
  if (!identity.city) {
    const m = text.match(/\b([A-Z][a-zA-Z.'-]+(?: [A-Z][a-zA-Z.'-]+){0,2}),\s*([A-Z]{2})\s+(\d{5})(?:-\d{4})?\b/);
    if (m) {
      identity.city = m[1];
      identity.region ??= m[2];
      identity.postalCode ??= m[3];
    }
  }
  identity.phone ??= tel ?? text.match(PHONE)?.[0];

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

  const page: PageAudit & { text: string } = {
    url, title, description, h1, words, schemaTypes, imagesNoAlt, images, hasViewport, canonical, hasOg, hasFaq, hasTelLink: Boolean(tel), text,
  };
  return { page, links, headings, identity, schemaComplete, scripts };
}

async function sitemapUrls(origin: string, robotsText: string | null): Promise<string[]> {
  const declared = robotsText ? [...robotsText.matchAll(/^\s*sitemap:\s*(\S+)/gim)].map((m) => m[1]) : [];
  const candidates = declared.length ? declared : [`${origin}/sitemap.xml`, `${origin}/sitemap_index.xml`];
  const urls: string[] = [];
  for (const sm of candidates.slice(0, 2)) {
    try {
      const r = await get(sm, 6000);
      if (!r.ok) continue;
      const xml = await r.text();
      const locs = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);
      // A sitemap index: read the first child sitemap (usually pages).
      if (/<sitemapindex/i.test(xml)) {
        const child = locs.find((l) => /page/i.test(l)) ?? locs[0];
        if (child) {
          const c = await get(child, 6000).then((x) => (x.ok ? x.text() : "")).catch(() => "");
          urls.push(...[...c.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]));
        }
      } else urls.push(...locs);
      if (urls.length) break;
    } catch {
      /* no sitemap */
    }
  }
  return urls.filter((u) => u.startsWith(origin));
}

/** Just the business identity from the homepage (fast; for search). */
export async function readIdentity(website: string): Promise<{ origin: string; identity: SiteIdentity; title?: string } | null> {
  let origin: string;
  try {
    origin = new URL(website.startsWith("http") ? website : `https://${website}`).origin;
  } catch {
    return null;
  }
  try {
    const res = await get(`${origin}/`, 8000);
    if (!res.ok) return { origin: new URL(res.url || origin).origin, identity: {} };
    const finalOrigin = new URL(res.url || origin).origin;
    const { page, identity } = parsePage(res.url || `${origin}/`, await res.text());
    identity.name ??= nameFromTitle(page.title);
    return { origin: finalOrigin, identity, title: page.title };
  } catch {
    return null;
  }
}

export function nameFromTitle(title: string) {
  const parts = title.split(/\s[|–—-]\s|\s·\s/).map((s) => s.trim()).filter(Boolean);
  if (!parts.length) return undefined;
  // "Home | Acme Dental" → "Acme Dental"; "Acme Dental | Dentist in Austin" → "Acme Dental"
  const notHome = parts.filter((p) => !/^(home|welcome|homepage)$/i.test(p));
  return (notHome.length > 1 ? notHome.sort((a, b) => a.length - b.length)[0] : notHome[0] ?? parts[0]).slice(0, 80);
}

export async function scanWebsite(website: string, maxPages = 15, opts: { googlePhone?: string; googleStreet?: string; deadlineMs?: number; onPage?: (url: string, title: string) => void; reach?: "local" | "online" } = {}): Promise<WebsiteScan> {
  const deadline = Date.now() + (opts.deadlineMs ?? 14_000);
  let origin: string;
  try {
    origin = new URL(website.startsWith("http") ? website : `https://${website}`).origin;
  } catch {
    return { origin: website, pages: [], blockedBots: [], services: [], identity: {}, checks: [], error: "Not a valid web address" };
  }

  // Follow the homepage redirect first (http → https, apex → www).
  const homeStarted = Date.now();
  let home: Response | null = null;
  try {
    home = await get(`${origin}/`);
    if (home.url) origin = new URL(home.url).origin;
  } catch {
    home = null;
  }
  const homeMs = Date.now() - homeStarted;

  // robots.txt: obey it for ourselves, and report which AI bots it blocks.
  let robots: ReturnType<typeof robotsParser> | null = null;
  let robotsText: string | null = null;
  try {
    const r = await get(`${origin}/robots.txt`, 6000);
    if (r.ok) {
      robotsText = await r.text();
      robots = robotsParser(`${origin}/robots.txt`, robotsText);
    }
  } catch {
    robots = null;
  }
  const blockedBots = robots ? AI_BOTS.filter((bot) => robots!.isDisallowed(`${origin}/`, bot)) : [];
  const allowed = (u: string) => !robots || robots.isAllowed(u, "VisibloomBot") !== false;

  const [smUrls, llms] = await Promise.all([
    sitemapUrls(origin, robotsText),
    get(`${origin}/llms.txt`, 5000).then((r) => r.ok && !/<html/i.test(r.headers.get("content-type") ?? "")).catch(() => false),
  ]);

  const pages: WebsiteScan["pages"] = [];
  const headings: string[] = [];
  const identity: SiteIdentity = {};
  let schemaComplete = 0;
  let maxScripts = 0;
  const allLinks = new Set<string>();
  const seen = new Set<string>();
  // "/index.html" is the homepage again, not a page of its own.
  const norm = (u: string) => u.replace(/\/index\.(html?|php)$/i, "/").replace(/\/$/, "");
  const queue: string[] = [];
  const enqueue = (urls: string[]) => {
    for (const u of urls) {
      if (!u.startsWith(origin) || SKIP.test(u) || seen.has(norm(u)) || queue.some((q) => norm(q) === norm(u))) continue;
      queue.push(u);
    }
    queue.sort((a, b) => Number(PRIORITY.test(b)) - Number(PRIORITY.test(a)));
  };

  const absorb = (url: string, html: string) => {
    const p = parsePage(url, html);
    pages.push(p.page);
    try {
      opts.onPage?.(p.page.url, p.page.title);
    } catch {}
    headings.push(...p.headings);
    for (const [k, v] of Object.entries(p.identity)) if (v && !identity[k as keyof SiteIdentity]) identity[k as keyof SiteIdentity] = v;
    schemaComplete = Math.max(schemaComplete, p.schemaComplete);
    maxScripts = Math.max(maxScripts, p.scripts);
    p.links.filter((l) => l.startsWith(origin)).forEach((l) => allLinks.add(l));
    enqueue(p.links);
  };

  seen.add(norm(`${origin}/`));
  if (home?.ok && (home.headers.get("content-type") ?? "").includes("html")) absorb(home.url || `${origin}/`, await home.text());
  enqueue(smUrls.slice(0, 200));

  // Read the rest in small parallel batches until we have enough or run out of time.
  while (queue.length && pages.length < maxPages && Date.now() < deadline) {
    const batch = queue.splice(0, Math.min(5, maxPages - pages.length)).filter((u) => allowed(u));
    batch.forEach((u) => seen.add(norm(u)));
    const results = await Promise.all(
      batch.map((u) =>
        get(u, Math.max(2000, Math.min(8000, deadline - Date.now())))
          .then(async (r) => (r.ok && (r.headers.get("content-type") ?? "").includes("html") ? { u: r.url || u, html: await r.text() } : null))
          .catch(() => null),
      ),
    );
    for (const r of results) if (r && !pages.some((p) => norm(p.url) === norm(r.u))) absorb(r.u, r.html);
  }

  if (!pages.length) {
    const blocked = home && (home.status === 403 || home.status === 401 || home.status === 503);
    return {
      origin, pages, blockedBots, services: [], identity, checks: [],
      error: blocked
        ? `This website refused automated visitors (error ${home!.status}). AI crawlers are likely refused too.`
        : "We couldn't read this website (it may be down, block automated visitors or need JavaScript).",
    };
  }
  identity.name ??= nameFromTitle(pages[0].title);

  // Service guesses: short headings that read like offerings.
  const services = [...new Set(headings)]
    .filter((h) => h.length >= 4 && h.length <= 40 && h.split(" ").length <= 5)
    .filter((h) => !/welcome|about|contact|home|menu|faq|review|testimonial|team|blog|news|call|book|hours|location|why|our story|question|get in touch|follow|subscribe|newsletter/i.test(h))
    // Bare section labels ("Services", "Our services", "What we do") aren't services.
    .filter((h) => !/^(our |all |more |view |see )?(services|treatments|specialties|solutions|products|offerings|what we (do|offer)|patient (info|resources)|resources|gallery|careers|specials|offers)$/i.test(h.trim()))
    .filter((h) => !identity.name || h.toLowerCase() !== identity.name.toLowerCase())
    .slice(0, 8);

  const checks = auditChecks({ origin, pages, blockedBots, hasSitemap: smUrls.length > 0, llms, identity, schemaComplete, homeMs, maxScripts, services, links: [...allLinks], google: opts, reach: opts.reach });
  return { origin, pages, blockedBots, services, businessName: identity.name, identity, checks };
}

const path = (u: string) => {
  try {
    return new URL(u).pathname || "/";
  } catch {
    return u;
  }
};

/** Everything we check, each with what we found. Exported for tests. */
export function auditChecks(x: {
  origin: string;
  pages: WebsiteScan["pages"];
  blockedBots: string[];
  hasSitemap: boolean;
  llms: boolean;
  identity: SiteIdentity;
  schemaComplete: number;
  homeMs: number;
  maxScripts: number;
  services: string[];
  links?: string[];             // internal links seen (pages exist even if we didn't read them)
  google?: { googlePhone?: string; googleStreet?: string };
  /** Online businesses serve customers anywhere: no neighbourhood check for them. */
  reach?: "local" | "online";
}): SiteCheck[] {
  const { pages } = x;
  const home = pages[0];
  const all = [...pages.map((p) => p.text), x.identity.street ?? ""].join(" ").toLowerCase();
  const urls = [...pages.map((p) => p.url), ...(x.links ?? [])].map((u) => u.toLowerCase().replace(/^https?:\/\/[^/]+/, ""));
  const has = (re: RegExp) => urls.some((u) => re.test(u)) || pages.some((p) => p.h1.some((h) => re.test(h.toLowerCase())));
  const types = pages.flatMap((p) => p.schemaTypes);
  const localSchema = types.some((t) => /LocalBusiness|Dentist|Restaurant|Store|Service|Medical|Legal|Home|Auto|Beauty|Health|Agent|Contractor|Plumber|Electrician|Attorney|Physician|Clinic|Salon|Spa/i.test(t) && !/^(WebSite|WebPage)$/.test(t));
  const c: SiteCheck[] = [];
  const push = (ok: boolean, id: CheckId, weight: number, title: string, good: string, bad: string, affected?: string[]) =>
    c.push({ id, ok, weight, title, detail: ok ? good : bad, pages: ok ? undefined : affected?.slice(0, 8) });

  push(x.origin.startsWith("https://"), "https", 6, "Secure (https) website", "Your site uses https.", "Your site isn't served over https. Browsers flag it as unsafe and AI tools trust it less.");
  push(!x.blockedBots.length, "ai-crawlers", 10, "AI crawlers can read your site", "robots.txt lets ChatGPT, Perplexity, Google and Bing crawlers in.", `robots.txt blocks ${x.blockedBots.join(", ")}, so these AI tools can't read your site.`);
  const avgWords = pages.reduce((s, p) => s + p.words, 0) / pages.length;
  push(!(avgWords < 80 && x.maxScripts > 8), "js-only", 9, "Content readable without JavaScript", "Your text is in the page itself, where AI crawlers can read it.", "Most of your content only appears after JavaScript runs. Many AI crawlers don't run JavaScript, so they see an almost empty page.");
  push(x.hasSitemap, "sitemap", 4, "Sitemap for crawlers", "Your site has a sitemap, so crawlers can find every page.", "No sitemap.xml found. A sitemap helps search and AI crawlers find all your pages.");
  push(x.llms, "llms-txt", 2, "llms.txt summary for AI", "Your site has an llms.txt file describing it for AI.", "No llms.txt: an emerging, optional file that gives AI tools a plain summary of your business. Cheap to add.");
  push(x.homeMs < 2500, "speed", 4, "Fast homepage", `Your homepage answered in ${(x.homeMs / 1000).toFixed(1)}s.`, `Your homepage took ${(x.homeMs / 1000).toFixed(1)}s to answer. Slow pages get crawled less and lose visitors.`);

  const noTitle = pages.filter((p) => !p.title || p.title.length < 10);
  const dupTitles = pages.filter((p, i) => p.title && pages.findIndex((q) => q.title === p.title) !== i);
  push(!noTitle.length && dupTitles.length <= 1, "titles", 6, "Every page has its own clear title", "Each page has a distinct title.", `${noTitle.length + dupTitles.length} page(s) have a missing, very short or duplicate title. Titles tell AI what each page is about.`, [...noTitle, ...dupTitles].map((p) => path(p.url)));
  const noDesc = pages.filter((p) => p.description.length < 50);
  push(noDesc.length <= pages.length * 0.2, "descriptions", 4, "Page summaries (meta descriptions)", "Your pages have summaries.", `${noDesc.length} of ${pages.length} pages have no proper summary (meta description). AI and Google use it to describe the page.`, noDesc.map((p) => path(p.url)));
  const badH1 = pages.filter((p) => p.h1.length !== 1);
  push(badH1.length <= pages.length * 0.2, "h1", 4, "One main heading per page", "Each page has one main heading.", `${badH1.length} page(s) have no main heading (H1) or several. One clear heading tells AI the page's topic.`, badH1.map((p) => path(p.url)));
  const thin = pages.filter((p) => p.words < 250);
  push(thin.length <= pages.length * 0.4, "thin", 7, "Pages with real substance", "Your pages have enough detail for AI to quote.", `${thin.length} of ${pages.length} pages have under 250 words. AI quotes pages that answer questions in detail: what you do, for whom, prices, process.`, thin.map((p) => path(p.url)));
  push(Boolean(home?.hasViewport), "viewport", 5, "Mobile-friendly setup", "Your pages are set up for phones.", "Your homepage isn't set up for phones (no viewport tag). Google ranks mobile-unfriendly sites lower.");
  const imgs = pages.reduce((s, p) => s + p.images, 0);
  const noAlt = pages.reduce((s, p) => s + p.imagesNoAlt, 0);
  push(!imgs || noAlt / imgs < 0.3, "alt-text", 3, "Images described with alt text", "Your images have descriptions.", `${noAlt} of ${imgs} images have no description (alt text). AI can't see images; alt text tells it what they show.`, pages.filter((p) => p.imagesNoAlt > 0).map((p) => path(p.url)));
  push(Boolean(home?.hasOg), "og", 2, "Share previews (Open Graph)", "Links to your site show a proper preview.", "Your homepage has no Open Graph tags, so shared links show no title or image.");

  push(localSchema, "schema-local", 8, "Business details marked up for AI (schema.org)", "Your site describes your business in schema.org markup.", "Your site doesn't describe your business in schema.org markup (name, address, phone, hours). It's the format AI and Google read directly.");
  if (localSchema) {
    push(x.schemaComplete >= 5, "schema-complete", 5, "Complete business markup", "Your business markup includes the key details.", "Your business markup is missing key details. Include address, phone, opening hours, geo coordinates, rating and links to your profiles (sameAs).");
  }
  push(pages.some((p) => p.hasFaq), "faq", 7, "FAQ that answers customer questions", "Your site answers common questions.", "No FAQ found. Questions and answers in your customers' own words are exactly what AI looks for when answering them.");
  push(Boolean(x.identity.phone) && pages.some((p) => p.hasTelLink || PHONE.test(p.text)), "phone-visible", 6, "Phone number on the site", "Your phone number is on the site.", "We couldn't find your phone number on the site. AI and customers need a way to reach you.");
  if (x.google?.googlePhone || x.google?.googleStreet) {
    const sitePhones = new Set(pages.flatMap((p) => [...p.text.matchAll(new RegExp(PHONE, "g"))].map((m) => phoneDigits(m[0]))).concat(phoneDigits(x.identity.phone)));
    const phoneOk = !x.google.googlePhone || sitePhones.has(phoneDigits(x.google.googlePhone));
    const streetNum = x.google.googleStreet?.match(/^\d+/)?.[0];
    const streetOk = !streetNum || new RegExp(`\\b${streetNum}\\b`).test(all);
    push(phoneOk && streetOk, "nap", 8, "Same name, address and phone as Google", "Your site's phone and address match your Google profile.", `Your site and Google profile don't match: ${[!phoneOk && "the phone number differs", !streetOk && "the street address isn't on the site"].filter(Boolean).join(" and ")}. Mismatches make AI unsure which details are right.`);
  }
  push(has(/service|treatment|what-we-do|practice-areas|solutions/) || x.services.length >= 3, "service-pages", 7, "A page for each service", "Your services have their own pages.", "We didn't find pages for individual services. One page per service lets AI recommend you for that service.");
  push(/testimonial|review|★|stars|what (our|my) (clients|customers|patients) say/i.test(all), "reviews-on-site", 5, "Reviews shown on your site", "Your site shows customer reviews.", "Your site doesn't show customer reviews. Quoting real reviews (with permission) gives AI proof you're good.");
  push(has(/about|our-story|team|who-we-are/), "about", 4, "About page", "You have an about page.", "No about page found. Who you are, how long you've served the area and your credentials build AI's trust in you.");
  push(has(/contact|get-in-touch|book|appointment/), "contact", 4, "Contact page", "You have a contact page.", "No contact page found.");
  if (x.reach === "online")
    push(/worldwide|international|globally|nationwide|countries|across the (us|usa|uk|eu|world)|ship(s|ping)? to|available in|customers (in|from|across)|clients (in|from|across)|anywhere in/i.test(all), "markets", 5, "Where your customers are", "Your site says where you serve customers.", "Your site doesn't say where your customers can be (worldwide, the US, the UK and Europe…). AI uses this to recommend you to people in those places.");
  else push(has(/area|location|serv(e|ing)|neighborhood|city|cities|near/) || /\bareas? (we )?serve|service areas?|serving\b/i.test(all), "areas", 6, "Areas you serve", "Your site says which areas you serve.", "Your site doesn't clearly say which neighbourhoods or towns you serve. AI matches 'near me' questions using exactly this.");
  return c;
}
