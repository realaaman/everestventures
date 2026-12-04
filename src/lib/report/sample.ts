import type { CitationSource, Competitor, EngineKey, EngineMeta, Intent, PromptResult, Report, ReportPrompt, Sentiment } from "./types";
import { SLIDE_ORDER } from "./types";

// The public sample report. Everything here is fictional: the business, its
// competitors and every website (all on the reserved .example domain), and the
// answers are generated from a fixed seed so the deck is coherent and stable.
// Each slide carries SAMPLE_LABEL.

const BRAND = "Northvale Plumbing & Heating";
const DOMAIN = "northvale-plumbing.example";

const COMPETITORS: (Competitor & { pull: number })[] = [
  { name: "Copperline Drain Co.", domain: "copperline-drain.example", pull: 0.46 },
  { name: "Pecan Hollow Plumbing", domain: "pecanhollow-plumbing.example", pull: 0.38 },
  { name: "Tallgrass Rooter", domain: "tallgrass-rooter.example", pull: 0.27 },
  { name: "Ostrander Heating & Air", domain: "ostrander-heating.example", pull: 0.21 },
  { name: "Bramblewood Plumbing", domain: "bramblewood-plumbing.example", pull: 0.14 },
];

const SOURCES: (CitationSource & { w: Partial<Record<Intent, number>> })[] = [
  { url: `https://${DOMAIN}/`, domain: DOMAIN, title: "Northvale Plumbing & Heating", kind: "own", w: { local: 3, trust: 4, commercial: 2 } },
  { url: `https://${DOMAIN}/water-heaters`, domain: DOMAIN, title: "Water heater repair", kind: "own", w: { transactional: 2, informational: 2, local: 2 } },
  { url: "https://localreviews.example/austin/plumbers", domain: "localreviews.example", title: "Best plumbers in Austin (reviews)", kind: "review", w: { commercial: 4, local: 4, trust: 3 } },
  { url: "https://localreviews.example/biz/copperline-drain", domain: "localreviews.example", title: "Copperline Drain Co. reviews", kind: "review", w: { trust: 1, comparison: 2 } },
  { url: "https://citydirectory.example/austin/plumbing", domain: "citydirectory.example", title: "Austin plumbing directory", kind: "directory", w: { local: 3, transactional: 2 } },
  { url: "https://austin-homeowners.example/forum/emergency-plumber", domain: "austin-homeowners.example", title: "Forum: who do you call for a burst pipe?", kind: "forum", w: { transactional: 3, local: 2 } },
  { url: "https://austin-homeowners.example/forum/tankless-worth-it", domain: "austin-homeowners.example", title: "Forum: is tankless worth it in Texas?", kind: "forum", w: { informational: 3, comparison: 2 } },
  { url: "https://homeservices-journal.example/guides/water-heater-cost", domain: "homeservices-journal.example", title: "Water heater replacement cost guide", kind: "publication", w: { informational: 4, commercial: 2 } },
  { url: "https://homeservices-journal.example/top-austin-plumbers", domain: "homeservices-journal.example", title: "Top-rated Austin plumbers this year", kind: "publication", w: { commercial: 3, comparison: 3 } },
  { url: "https://austin-daily.example/home/freeze-prep-plumbers", domain: "austin-daily.example", title: "Local plumbers on preparing for a freeze", kind: "news", w: { informational: 2, local: 1 } },
  { url: "https://copperline-drain.example/drain-cleaning", domain: "copperline-drain.example", title: "Drain cleaning in Austin", kind: "competitor", w: { transactional: 3, commercial: 2 } },
  { url: "https://pecanhollow-plumbing.example/water-heaters", domain: "pecanhollow-plumbing.example", title: "Water heater installation", kind: "competitor", w: { commercial: 2, comparison: 2 } },
  { url: "https://tallgrass-rooter.example/emergency", domain: "tallgrass-rooter.example", title: "24/7 emergency plumbing", kind: "competitor", w: { transactional: 3 } },
];

const PROMPTS: [string, Intent, boolean][] = [
  ["Best plumber in Austin", "commercial", false],
  ["Who's the most reliable plumbing company in Austin, TX?", "commercial", false],
  ["Emergency plumber near me open now in Austin", "transactional", false],
  ["Burst pipe at night in Austin — who should I call?", "transactional", false],
  ["Plumber in South Austin who can come today", "local", false],
  ["Water heater repair in North Austin", "local", false],
  ["Best company to replace a water heater in Austin", "commercial", false],
  ["Tankless vs tank water heater for an Austin home", "comparison", false],
  ["Copperline Drain vs other Austin drain cleaners", "comparison", false],
  ["Affordable drain cleaning service in Austin", "transactional", false],
  ["How much does water heater replacement cost in Austin?", "informational", false],
  ["How do I stop pipes freezing in a Texas cold snap?", "informational", false],
  ["Which Austin plumbers have the best reviews?", "trust", false],
  ["Licensed plumber for a kitchen remodel in Round Rock", "local", false],
  ["Who installs whole-home water filtration in Austin?", "commercial", false],
  ["Is Northvale Plumbing & Heating trustworthy?", "trust", true],
  ["What does Northvale Plumbing & Heating offer?", "informational", true],
  ["Northvale Plumbing & Heating reviews", "trust", true],
  ["Is Northvale Plumbing worth the price?", "commercial", true],
];

const ENGINES: EngineMeta[] = [
  { id: "chatgpt", status: "measured", model: "Illustrative model", via: "API with web search" },
  { id: "google_aio", status: "measured", via: "Google results via a data provider" },
  { id: "google_ai_mode", status: "measured", via: "Google results via a data provider" },
  { id: "gemini", status: "measured", model: "Illustrative model", via: "API with Google Search grounding" },
  { id: "perplexity", status: "measured", model: "Illustrative model", via: "API" },
  { id: "claude", status: "measured", model: "Illustrative model", via: "API with web search" },
  { id: "grok", status: "not_measured" },
  { id: "copilot", status: "not_measured" },
];

const ENGINE_PULL: Partial<Record<EngineKey, number>> = { chatgpt: 0.9, google_aio: 1.25, google_ai_mode: 1.1, gemini: 1, perplexity: 1.45, claude: 0.55 };
const BASE: Record<Intent, number> = { local: 0.32, transactional: 0.2, commercial: 0.24, comparison: 0.12, informational: 0.1, trust: 0.3 };

/** Small seeded PRNG (mulberry32): the same sample every time. */
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickSources(r: () => number, intent: Intent, mentioned: boolean, engine: EngineKey) {
  const out: string[] = [];
  const max = engine === "claude" ? 2 : engine === "chatgpt" ? 3 : 4;
  for (const s of SOURCES) {
    if (s.kind === "own" && !mentioned) continue;
    const w = s.w[intent] ?? 0.2;
    if (r() < w / 7) out.push(s.url);
  }
  return out.slice(0, max);
}

function results(prompt: (typeof PROMPTS)[number], r: () => number): PromptResult[] {
  const [, intent, branded] = prompt;
  const out: PromptResult[] = [];
  for (const e of ENGINES.filter((x) => x.status === "measured")) {
    for (let run = 0; run < 2; run++) {
      if (e.id === "google_ai_mode" && r() < 0.12) {
        out.push({ engine: e.id, run, mentioned: false, recommended: false, cited: false, position: null, competitors: [], sources: [], sentiment: null, failed: true });
        continue;
      }
      const p = branded ? 0.9 : Math.min(0.92, BASE[intent] * (ENGINE_PULL[e.id] ?? 1));
      const mentioned = r() < p;
      const competitors = branded ? (r() < 0.3 ? [COMPETITORS[0].name] : []) : COMPETITORS.filter((c) => r() < c.pull * (intent === "informational" ? 0.5 : 1)).map((c) => c.name);
      const recommended = mentioned && r() < (branded ? 0.45 : 0.72);
      const sources = pickSources(r, intent, mentioned, e.id);
      const cited = mentioned && sources.some((s) => s.includes(DOMAIN));
      const listed = mentioned && !branded && competitors.length > 0;
      const s = r();
      const sentiment: keyof Sentiment | null = mentioned ? (s < 0.62 ? "positive" : s < 0.86 ? "neutral" : s < 0.95 ? "mixed" : "negative") : null;
      out.push({ engine: e.id, run, mentioned, recommended, cited, position: listed ? 1 + Math.floor(r() * (competitors.length + 1)) : null, competitors, sources, sentiment });
    }
  }
  return out;
}

export function sampleReport(): Report {
  const r = rng(20261204);
  const prompts: ReportPrompt[] = PROMPTS.map((p, i) => ({ id: `p${i + 1}`, text: p[0], intent: p[1], branded: p[2], results: results(p, r) }));
  return {
    version: 1,
    methodology: "vb-1",
    id: "sample",
    sample: true,
    createdAt: "2026-12-01T15:00:00Z",
    prospect: { name: BRAND, domain: DOMAIN, category: "Plumbing & heating", city: "Austin", region: "TX", country: "United States", language: "English" },
    engines: ENGINES,
    prompts,
    competitors: COMPETITORS.map(({ name, domain }) => ({ name, domain })),
    sources: SOURCES.map(({ w: _w, ...s }) => s),
    perception: {
      description:
        "AI assistants describe Northvale Plumbing & Heating as a family-run Austin plumber known for water heater work and friendly technicians, usually as one option among several rather than a first choice.",
      positioning: "Dependable, mid-priced residential plumber; strongest association is water heaters.",
      services: ["Water heater repair & replacement", "Leak repair", "Drain cleaning", "Fixture installation"],
      missing: ["24/7 emergency service", "Whole-home water filtration", "Tankless installation", "Round Rock & Pflugerville service area"],
      topics: ["water heaters", "friendly technicians", "on-time arrival", "fair quotes", "South Austin"],
      incorrect: [
        { claim: "“Northvale doesn’t offer emergency or after-hours service.”", engine: "chatgpt", note: "The website lists 24/7 emergency calls, but only on the contact page, which AI rarely cites." },
        { claim: "“Opening hours: Monday to Friday only.”", engine: "gemini", note: "Saturday hours exist on the website but not on every directory listing." },
      ],
      inconsistencies: ["Perplexity lists Round Rock as a service area; ChatGPT and Claude say Austin only.", "Google’s AI Overview gives a different phone number from the website (an old directory listing)."],
    },
    evidence: [
      { engine: "perplexity", prompt: "Water heater repair in North Austin", text: "For water heater repair in North Austin, homeowners often recommend Northvale Plumbing & Heating, praised in reviews for same-day visits, alongside Pecan Hollow Plumbing and Copperline Drain Co." },
      { engine: "chatgpt", prompt: "Emergency plumber near me open now in Austin", text: "For emergencies in Austin, consider Tallgrass Rooter, which advertises 24/7 service, or Copperline Drain Co. Always check licensing and ask for an upfront quote." },
      { engine: "google_aio", prompt: "Best plumber in Austin", text: "Highly rated Austin plumbers include Copperline Drain Co., Pecan Hollow Plumbing and Northvale Plumbing & Heating, according to local review sites." },
      { engine: "claude", prompt: "Best company to replace a water heater in Austin", text: "Pecan Hollow Plumbing and Ostrander Heating & Air both publish detailed water heater replacement pages with pricing ranges, which makes them easy to compare." },
      { engine: "gemini", prompt: "Is Northvale Plumbing & Heating trustworthy?", text: "Northvale Plumbing & Heating has strong reviews mentioning punctual technicians and fair quotes. A few reviewers mention waiting several days for a non-urgent appointment." },
    ],
    sentiment: {
      sources: { positive: 14, neutral: 6, negative: 1, mixed: 3 },
      trust: ["Punctual technicians", "Clear, fair quotes", "Family-run, local", "Water heater expertise"],
      concerns: ["Wait times for non-urgent jobs", "Unclear whether emergency calls are covered", "Few reviews about larger remodel work"],
    },
    technical: [
      { id: "robots", label: "Robots.txt allows AI search crawlers", status: "pass", detail: "OAI-SearchBot, PerplexityBot and Googlebot can read the site." },
      { id: "sitemap", label: "XML sitemap", status: "pass", detail: "Found at /sitemap.xml with 14 URLs." },
      { id: "schema-org", label: "LocalBusiness / Plumber schema", status: "fail", detail: "No structured data describes the business, its hours or service area.", fix: "Add Plumber schema with address, hours, phone, areaServed and services.", urls: [`https://${DOMAIN}/`] },
      { id: "service-schema", label: "Service pages are marked up", status: "warn", detail: "Service pages exist but have no Service or FAQPage markup.", fix: "Add Service and FAQPage schema to each service page.", urls: [`https://${DOMAIN}/water-heaters`, `https://${DOMAIN}/drains`] },
      { id: "emergency", label: "24/7 service is stated on key pages", status: "fail", detail: "Emergency service appears only on /contact, so AI often says it isn’t offered.", fix: "State 24/7 emergency service on the home page and in a dedicated page.", urls: [`https://${DOMAIN}/contact`] },
      { id: "headings", label: "Heading structure", status: "warn", detail: "The home page has three H1s and service names only in images.", fix: "One H1 per page; put service names in text headings.", urls: [`https://${DOMAIN}/`] },
      { id: "areas", label: "Service areas listed", status: "warn", detail: "Round Rock and Pflugerville jobs appear in reviews but not on the site.", fix: "List every area served, with a short page per main area." },
      { id: "canonical", label: "Canonical tags", status: "pass", detail: "Each page declares its canonical URL." },
      { id: "freshness", label: "Content freshness", status: "warn", detail: "The newest page was updated 14 months ago.", fix: "Refresh service pages and add new answer pages monthly." },
      { id: "speed", label: "Page performance", status: "pass", detail: "Home page loads in under 2 seconds on mobile (sampled once)." },
    ],
    content: [
      { title: "24/7 emergency plumber in Austin: what to do and who to call", cluster: "Emergencies", intent: "transactional", prompts: ["Emergency plumber near me open now in Austin", "Burst pipe at night in Austin — who should I call?"], competitorSources: ["tallgrass-rooter.example/emergency"], effort: "low", priority: "high", format: "Service landing page", brief: ["Open with: yes, 24/7, phone number, typical arrival time", "What to do in the first 10 minutes of a burst pipe", "Areas covered at night", "FAQ: after-hours pricing, weekends, holidays"] },
      { title: "Water heater replacement cost in Austin (2026 price guide)", cluster: "Water heaters", intent: "informational", prompts: ["How much does water heater replacement cost in Austin?", "Best company to replace a water heater in Austin"], competitorSources: ["pecanhollow-plumbing.example/water-heaters", "homeservices-journal.example/guides/water-heater-cost"], effort: "medium", priority: "high", format: "Pricing guide", brief: ["Price ranges by tank size and fuel type (only real ranges you quote)", "What changes the price: permits, venting, removal", "Tank vs tankless running costs", "How Northvale quotes"] },
      { title: "Tank vs tankless water heaters for Austin homes", cluster: "Water heaters", intent: "comparison", prompts: ["Tank vs tankless water heater for an Austin home"], competitorSources: ["austin-homeowners.example/forum/tankless-worth-it"], effort: "medium", priority: "medium", format: "Comparison page", brief: ["Upfront vs running cost", "Hard water and Texas winters", "Which homes suit tankless", "Installation time"] },
      { title: "Plumber in Round Rock and Pflugerville", cluster: "Service areas", intent: "local", prompts: ["Licensed plumber for a kitchen remodel in Round Rock"], competitorSources: ["citydirectory.example/austin/plumbing"], effort: "low", priority: "medium", format: "Area page", brief: ["Neighbourhoods covered", "Typical jobs there (from reviews)", "Arrival times", "Local reviews"] },
      { title: "Preparing Austin pipes for a freeze", cluster: "Seasonal", intent: "informational", prompts: ["How do I stop pipes freezing in a Texas cold snap?"], competitorSources: ["austin-daily.example/home/freeze-prep-plumbers"], effort: "low", priority: "low", format: "Educational article", brief: ["Checklist before a freeze", "What to do if a pipe bursts", "When to call a plumber"] },
    ],
    pageFixes: [
      { url: `https://${DOMAIN}/`, issue: "Emergency service isn’t mentioned", prompt: "Emergency plumber near me open now in Austin", fix: "Add a short block stating 24/7 emergency calls with the phone number.", heading: "24/7 emergency plumbing across Austin", effort: "low", priority: "high", before: "Quality plumbing for Austin homes.", after: "Quality plumbing for Austin homes, with a technician on call 24/7 for burst pipes and leaks." },
      { url: `https://${DOMAIN}/water-heaters`, issue: "No prices or comparison", prompt: "Best company to replace a water heater in Austin", fix: "Add typical price ranges and a tank-vs-tankless section.", heading: "What a water heater replacement costs", effort: "medium", priority: "high" },
      { url: `https://${DOMAIN}/drains`, issue: "Thin page (120 words)", prompt: "Affordable drain cleaning service in Austin", fix: "Explain methods, pricing approach and when to call; add FAQs.", heading: "Drain cleaning: what we do and what it costs", effort: "medium", priority: "medium" },
    ],
    outreach: [
      { site: "localreviews.example", url: "https://localreviews.example/austin/plumbers", topic: "Best plumbers in Austin", competitors: ["Copperline Drain Co.", "Pecan Hollow Plumbing"], citations: 0, reason: "The most-cited source for “best plumber” questions; Northvale’s profile is incomplete.", approach: "Claim and complete the profile: services, hours, emergency calls, photos. Ask recent customers for reviews (no incentives)." },
      { site: "homeservices-journal.example", url: "https://homeservices-journal.example/top-austin-plumbers", topic: "Top-rated Austin plumbers", competitors: ["Copperline Drain Co.", "Tallgrass Rooter"], citations: 0, reason: "An editorial list AI quotes for comparison questions; Northvale isn’t on it.", approach: "Send the editor a short, factual note with licensing, years in business and review rating; offer a quote for their next water-heater guide." },
      { site: "citydirectory.example", url: "https://citydirectory.example/austin/plumbing", topic: "Austin plumbing directory", competitors: ["Bramblewood Plumbing", "Tallgrass Rooter"], citations: 0, reason: "Lists an old phone number for Northvale, which AI repeats.", approach: "Correct the listing: phone, hours, service areas." },
      { site: "austin-homeowners.example", url: "https://austin-homeowners.example/forum/tankless-worth-it", topic: "Is tankless worth it?", competitors: ["Pecan Hollow Plumbing"], citations: 0, reason: "Forum threads AI cites for comparison questions.", approach: "Answer genuinely as the business (clearly identified), with practical advice; no links unless asked." },
    ],
    growth: { opportunities: null, targetRate: 0.45, ctr: 0.12, conversion: 0.18, customerValue: null },
    roadmap: [
      { phase: 1, action: "Add Plumber schema with hours, phone and service area", priority: "high", effort: "low", owner: "Visibloom", evidence: "No structured data found", measure: "Schema validates; AI answers show correct hours", due: "Week 1" },
      { phase: 1, action: "State 24/7 emergency service on the home page and a dedicated page", priority: "high", effort: "low", owner: "Visibloom", evidence: "ChatGPT says no emergency service", measure: "Named in emergency questions", due: "Week 1" },
      { phase: 1, action: "Correct the old phone number on directory listings", priority: "high", effort: "low", owner: "Owner", evidence: "Google AI Overview shows the wrong number", measure: "Consistent phone across AI answers", due: "Week 2" },
      { phase: 1, action: "Publish the water heater price guide", priority: "high", effort: "medium", owner: "Visibloom", evidence: "Competitors cited for cost questions", measure: "Cited for cost questions", due: "Week 3" },
      { phase: 2, action: "Area pages for Round Rock and Pflugerville", priority: "medium", effort: "low", owner: "Visibloom", evidence: "Reviews mention these areas; the site doesn’t", measure: "Named in local questions there", due: "Week 6" },
      { phase: 2, action: "Get listed in the most-cited editorial roundup", priority: "medium", effort: "medium", owner: "Owner", evidence: "Cited for comparison questions; Northvale absent", measure: "Listed; mention rate on comparison questions", due: "Week 7" },
      { phase: 2, action: "Re-scan and compare against the baseline", priority: "medium", effort: "low", owner: "Visibloom", evidence: "Baseline from this report", measure: "Visibility score change", due: "Week 8" },
      { phase: 3, action: "Scale the best-performing page formats", priority: "medium", effort: "medium", owner: "Visibloom", evidence: "Re-scan results", measure: "More questions won", due: "Week 10" },
      { phase: 3, action: "Re-check competitors and new cited sources", priority: "low", effort: "low", owner: "Visibloom", evidence: "Competitor leaderboard", measure: "Rank among competitors", due: "Week 12" },
    ],
    slides: SLIDE_ORDER.map((id) => ({ id })),
    limitations: [
      "Illustrative sample: the business, competitors, websites and answers are fictional.",
      "Each question was asked twice on each measured platform.",
      "Microsoft Copilot and Grok were not measured.",
    ],
  };
}
