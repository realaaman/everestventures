import { NextResponse, type NextRequest } from "next/server";
import { COUNTRY_CODES } from "@/lib/geo/config";
import { googleAioEngine } from "@/lib/scan/engines/google-aio";
import { openaiEngine } from "@/lib/scan/engines/openai";
import type { Business, RawAnswer } from "@/lib/scan/types";
import { body, text, throttle } from "@/lib/tools/server/gate";

// AI citation source finder: asks ChatGPT (with web search) and Google's AI
// Overviews a few "best X in city" questions and counts which websites they
// cite. Those are the sites worth being listed, reviewed or mentioned on.

const KIND: [RegExp, string][] = [
  [/(^|\.)(yelp|tripadvisor|trustpilot|angi|angieslist|homeadvisor|thumbtack|houzz|bbb|healthgrades|zocdoc|vitals|avvo|opentable|nextdoor|birdeye|g2|capterra|clutch|glassdoor|yell|checkatrade|trustatrader|treatwell|doctolib)\./i, "Reviews & directories"],
  [/(^|\.)(google|maps\.google|facebook|instagram|linkedin|x|twitter|tiktok|youtube|apple)\./i, "Platforms & social"],
  [/(^|\.)(reddit|quora)\./i, "Forums"],
  [/(^|\.)(wikipedia|wikidata)\./i, "Reference"],
  [/(news|times|post|herald|tribune|journal|gazette|chronicle|magazine|monthly|patch|eater|timeout|thrillist|forbes|bloomberg|cnn|bbc|nytimes|guardian)/i, "News & media"],
];
const kindOf = (d: string) => KIND.find(([re]) => re.test(d))?.[1] ?? "Websites & blogs";
const bare = (d: string) => d.replace(/^www\./, "").toLowerCase();

export async function POST(req: NextRequest) {
  const limited = await throttle(req, 5);
  if (limited) return limited;
  const chat = openaiEngine.available();
  const aio = googleAioEngine.available();
  if (!chat && !aio) return NextResponse.json({ error: "This tool isn’t available right now. Please try again later." }, { status: 503 });
  const b = await body(req);
  const category = text(b.category, 80);
  const city = text(b.city, 80);
  const countryName = text(b.country, 60) || "United States";
  const site = bare(text(b.website, 200).replace(/^https?:\/\//, "").replace(/\/.*$/, ""));
  if (category.length < 2) return NextResponse.json({ error: "Please enter what you do, like “family dentist”." }, { status: 400 });

  const where = city ? ` in ${city}` : "";
  const prompts = [`best ${category}${where}`, `top rated ${category}${where} with good reviews`, `which ${category}${where} do people recommend?`];
  const biz: Business = { name: "", category, city, country: COUNTRY_CODES[countryName] ?? "US", reach: city ? "local" : "online", searchCountry: countryName };

  const jobs: Promise<{ engine: string; prompt: string; a: RawAnswer | null }>[] = [];
  for (const p of prompts) {
    if (chat) jobs.push(openaiEngine.ask(`What are the ${p.replace(/^best /, "best ")}? Recommend a few and say where you found them.`, biz).then((a) => ({ engine: "ChatGPT", prompt: p, a }), () => ({ engine: "ChatGPT", prompt: p, a: null })));
    if (aio) jobs.push(googleAioEngine.ask(p, biz).then((a) => ({ engine: "Google AI Overviews", prompt: p, a: a.noAnswer ? null : a }), () => ({ engine: "Google AI Overviews", prompt: p, a: null })));
  }
  const runs = await Promise.all(jobs);
  const answered = runs.filter((r) => r.a);
  if (!answered.length) return NextResponse.json({ error: "The AI platforms didn’t answer just now. Please try again in a minute." }, { status: 502 });

  const map = new Map<string, { domain: string; count: number; engines: Set<string>; urls: Set<string> }>();
  for (const r of answered) {
    const seen = new Set<string>();
    for (const c of r.a!.citations) {
      const d = bare(c.domain);
      if (!d || seen.has(d)) continue;
      seen.add(d);
      const e = map.get(d) ?? { domain: d, count: 0, engines: new Set(), urls: new Set() };
      e.count++;
      e.engines.add(r.engine);
      if (e.urls.size < 3) e.urls.add(c.url);
      map.set(d, e);
    }
  }
  const sources = [...map.values()]
    .sort((a, b) => b.count - a.count || a.domain.localeCompare(b.domain))
    .slice(0, 30)
    .map((s) => ({ domain: s.domain, count: s.count, engines: [...s.engines], urls: [...s.urls], kind: kindOf(s.domain), yours: Boolean(site) && (s.domain === site || s.domain.endsWith(`.${site}`)) }));

  return NextResponse.json({
    category,
    city,
    answers: answered.length,
    asked: runs.length,
    engines: [...new Set(runs.map((r) => r.engine))],
    prompts,
    sources,
    yoursCited: sources.some((s) => s.yours),
    checkedAt: new Date().toISOString(),
  });
}
