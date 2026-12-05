import { buildResult, type SiteFacts } from "./build";
import type { GeoAnswer, GeoConfig, GeoResult } from "./types";

// The public sample: a fictional business on a reserved .example domain, with
// synthetic answers generated from a fixed seed. It runs through the same
// builder as real analyses. It is always labelled as illustrative.

export const GEO_SAMPLE_LABEL = "Illustrative demonstration — fictional company and synthetic data.";

const BRAND = "Northvale Plumbing & Heating";
const DOMAIN = "northvale-plumbing.example";
const RIVALS = [
  { name: "Lone Oak Plumbing Co.", domain: "loneoak-plumbing.example", weight: 0.85, rec: 0.9 },
  { name: "Capital City Rooter", domain: "capitalcityrooter.example", weight: 0.6, rec: 0.75 },
  { name: "Barton Creek Plumbers", domain: "bartoncreek-plumbers.example", weight: 0.45, rec: 0.7 },
  { name: "Hill Country Pipe Pros", domain: "hcpipepros.example", weight: 0.3, rec: 0.6 },
  { name: "Riverside Drain & Sewer", domain: "riverside-drain.example", weight: 0.2, rec: 0.5 },
];
const SOURCES = [
  { url: "https://reviews.atxlocal.example/plumbers/best-emergency", title: "Best emergency plumbers in Austin (2026)", withUs: 0.2 },
  { url: "https://directory.atxhomes.example/plumbing", title: "Austin plumbing directory", withUs: 0.5 },
  { url: "https://forum.atxneighbors.example/t/who-do-you-call-for-a-burst-pipe", title: "Who do you call for a burst pipe?", withUs: 0 },
  { url: "https://news.atxdaily.example/home/freeze-prep-plumbers", title: "Freeze prep: what local plumbers recommend", withUs: 0.3 },
  { url: "https://loneoak-plumbing.example/emergency-plumbing", title: "24/7 emergency plumbing in Austin", withUs: 0 },
  { url: "https://capitalcityrooter.example/burst-pipes", title: "Burst pipe repair", withUs: 0 },
];
const BLURBS = ["24/7 call-outs and upfront pricing", "well reviewed for fast response times", "licensed master plumbers, good with older homes", "handles drains, water heaters and leaks", "often recommended for weekend emergencies"];

function rng(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

const CFG: GeoConfig = {
  domain: DOMAIN,
  brand: BRAND,
  aliases: ["Northvale Plumbing"],
  competitors: ["loneoak-plumbing.example"],
  industry: "Plumbing",
  goal: "all",
  prompts: ["Best emergency plumber in Austin"],
  engines: ["chatgpt", "perplexity"],
  country: "United States",
  countryCode: "US",
  language: "English",
  runs: 4,
  variations: 2,
  paid: true,
};
const WORDINGS = ["Best emergency plumber in Austin", "Who should I call for a burst pipe in Austin tonight?", "Most reliable 24 hour plumbers in Austin TX"];

function answers(): GeoAnswer[] {
  const r = rng(20261206);
  const out: GeoAnswer[] = [];
  WORDINGS.forEach((prompt, variant) => {
    for (const engine of CFG.engines) {
      for (let run = 0; run < CFG.runs; run++) {
        const at = new Date(Date.UTC(2026, 11, 6, 9, variant * 10 + run)).toISOString();
        const youChance = engine === "perplexity" ? 0.45 : 0.3;
        const picks = RIVALS.filter((x) => r() < x.weight).map((x) => ({ name: x.name, recommended: r() < x.rec }));
        if (r() < youChance) picks.splice(Math.min(picks.length, 1 + Math.floor(r() * 3)), 0, { name: BRAND, recommended: r() < 0.75 });
        if (!picks.length) picks.push({ name: RIVALS[0].name, recommended: true });
        const named = picks.some((p) => p.name === BRAND);
        const lines = picks.map((p, i) => `${i + 1}. **${p.name}** – ${BLURBS[(i + run + variant) % BLURBS.length]}.`);
        const text = `For an urgent plumbing problem in Austin, these companies come up most often:\n\n${lines.join("\n")}\n\nCall ahead to confirm they can come out tonight, and ask for an estimate before work starts.`;
        const citations = SOURCES.filter((s) => r() < (named ? 0.35 + s.withUs : 0.4)).slice(0, 4).map((s) => ({ url: s.url, title: s.title, domain: new URL(s.url).hostname }));
        if (named && r() < 0.35) citations.push({ url: `https://${DOMAIN}/emergency`, title: "Emergency plumbing | Northvale", domain: DOMAIN });
        const recommended = picks.find((p) => p.name === BRAND)?.recommended ?? false;
        out.push({
          promptIndex: 0,
          variant,
          run,
          engine,
          prompt,
          model: engine === "chatgpt" ? "sample-model" : "sample-model",
          text,
          citations,
          at,
          named,
          position: named ? picks.findIndex((p) => p.name === BRAND) + 1 : null,
          ordered: true,
          brands: picks,
          recommended,
          sentiment: named ? (r() < 0.8 ? "positive" : "neutral") : null,
          judgedBy: "ai",
        });
      }
    }
  });
  return out;
}

const SITE: SiteFacts = {
  read: true,
  blockedBots: ["GPTBot"],
  checks: [
    { id: "https", title: "Secure (https) website", ok: true, detail: "Your site uses https." },
    { id: "ai-crawlers", title: "AI crawlers can read your site", ok: false, detail: "robots.txt blocks GPTBot. This is a training crawler, so it doesn’t affect ChatGPT search." },
    { id: "js-only", title: "Content readable without JavaScript", ok: true, detail: "Your text is in the page itself." },
    { id: "sitemap", title: "Sitemap for crawlers", ok: true, detail: "Your site has a sitemap." },
    { id: "faq", title: "FAQ that answers customer questions", ok: false, detail: "No FAQ found.", pages: ["/"] },
    { id: "schema-local", title: "Business details marked up for AI (schema.org)", ok: true, detail: "Your site describes your business in schema.org markup." },
    { id: "thin", title: "Pages with real substance", ok: false, detail: "3 of 6 pages have under 250 words.", pages: ["/services", "/water-heaters", "/contact"] },
  ],
  pages: [
    { url: `https://${DOMAIN}/`, title: "Northvale Plumbing & Heating | Austin plumbers", h1: ["Plumbing and heating in Austin"], words: 420, hasFaq: false, schemaTypes: ["Plumber"] },
    { url: `https://${DOMAIN}/services`, title: "Services | Northvale", h1: ["Our services"], words: 180, hasFaq: false, schemaTypes: [] },
    { url: `https://${DOMAIN}/water-heaters`, title: "Water heaters | Northvale", h1: ["Water heater repair"], words: 210, hasFaq: false, schemaTypes: [] },
    { url: `https://${DOMAIN}/about`, title: "About us | Northvale", h1: ["About Northvale"], words: 380, hasFaq: false, schemaTypes: [] },
  ],
};

const RIVAL_SITE: SiteFacts = {
  read: true,
  blockedBots: [],
  checks: [],
  pages: [
    { url: "https://loneoak-plumbing.example/emergency-plumbing", title: "24/7 emergency plumber in Austin | Lone Oak", h1: ["Emergency plumber in Austin"], words: 1150, hasFaq: true, schemaTypes: ["Plumber", "FAQPage"] },
    { url: "https://loneoak-plumbing.example/burst-pipe-vs-leak", title: "Burst pipe vs slow leak: what to do", h1: ["Burst pipe vs slow leak"], words: 900, hasFaq: true, schemaTypes: ["FAQPage"] },
  ],
};

export function geoSample(): GeoResult {
  const list = answers();
  const draft = buildResult({ cfg: CFG, brand: BRAND, answers: list, site: SITE, rival: { name: RIVALS[0].name, domain: RIVALS[0].domain, facts: RIVAL_SITE }, sample: true, createdAt: "2026-12-06T09:30:00.000Z" });
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  const leader = draft.leaderboard.find((b) => !b.you);
  return buildResult({
    cfg: CFG,
    brand: BRAND,
    answers: list,
    site: SITE,
    rival: { name: RIVALS[0].name, domain: RIVALS[0].domain, facts: RIVAL_SITE },
    sample: true,
    createdAt: "2026-12-06T09:30:00.000Z",
    insights: {
      summary: `${BRAND} was named in ${pct(draft.overall.rates.mention)} of ${draft.totals.valid} answers and recommended in ${pct(draft.overall.rates.recommendation)}. ${leader?.name} led, named in ${pct(leader?.mentionRate ?? 0)}. The answers lean on a local “best emergency plumbers” list and a neighbourhood forum thread that name competitors but rarely Northvale, and Northvale has no page dedicated to emergency call-outs.`,
      opportunity: "Publish a dedicated 24/7 emergency plumbing page for Austin, then get listed accurately on the local review roundup that most answers cite.",
      related: [
        { text: "Plumber open on Sunday in Austin", relevance: 5, note: "Same urgent intent, often a different shortlist." },
        { text: "How much does an emergency plumber cost in Austin?", relevance: 4, note: "Price questions often cite service pages." },
        { text: "Best plumber for old houses in Austin", relevance: 4, note: "Plays to a strength listed on the site." },
        { text: "Water heater repair same day Austin", relevance: 3, note: "Matches an existing service page." },
        { text: "Lone Oak Plumbing alternatives", relevance: 2, note: "Comparison prompt around the leader." },
      ],
      content: [
        {
          title: "24/7 Emergency Plumber in Austin: What Happens When You Call",
          prompt: "Best emergency plumber in Austin",
          intent: "transactional",
          format: "Service page",
          evidence: "The leader’s cited page is a dedicated emergency page; Northvale has none.",
          examples: ["https://loneoak-plumbing.example/emergency-plumbing"],
          headings: ["How fast we arrive", "What we fix after hours", "Upfront after-hours pricing", "Areas we cover tonight", "What to do before we arrive", "Emergency plumbing FAQ"],
          topics: ["Response times by neighbourhood", "After-hours call-out fee", "Shut-off valve steps", "Licensing"],
          effort: "medium",
          priority: "high",
        },
        {
          title: "Burst Pipe in Austin? A Step-by-Step Guide",
          prompt: "Who should I call for a burst pipe in Austin tonight?",
          intent: "informational",
          format: "Educational article",
          evidence: "The cited forum thread and the leader’s comparison article answer this; Northvale isn’t mentioned.",
          examples: ["https://forum.atxneighbors.example/t/who-do-you-call-for-a-burst-pipe"],
          headings: ["First five minutes", "Burst pipe or slow leak?", "When to call a plumber", "Freeze prevention"],
          topics: ["Shut-off valve location", "Insurance photos", "Typical repair costs"],
          effort: "low",
          priority: "medium",
        },
      ],
    },
  });
}
