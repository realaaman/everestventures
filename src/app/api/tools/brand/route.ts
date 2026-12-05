import { NextResponse, type NextRequest } from "next/server";
import { COUNTRY_CODES } from "@/lib/geo/config";
import { openaiEngine } from "@/lib/scan/engines/openai";
import { nameMatcher } from "@/lib/scan/names";
import { competitorsIn, parseAnswer } from "@/lib/scan/parse";
import type { Business, RawAnswer } from "@/lib/scan/types";
import { body, text, throttle } from "@/lib/tools/server/gate";

// "Is my business on ChatGPT?": two real ChatGPT questions (with web search, from
// the business's location). One asks what ChatGPT knows about the business by
// name; the other asks for recommendations in its category without naming it.

const UNKNOWN = /(couldn[’']?t|could not|can[’']?t|cannot|unable to|wasn[’']?t able to) (find|locate|verify|identify)|no (specific |reliable |public )?information|not (aware|familiar)|don[’']?t have (any )?(specific |reliable )?information|no (results|records|mention)/i;

export async function POST(req: NextRequest) {
  const limited = await throttle(req, 5);
  if (limited) return limited;
  if (!openaiEngine.available()) return NextResponse.json({ error: "This check isn’t available right now. Please try again later." }, { status: 503 });
  const b = await body(req);
  const name = text(b.name, 120);
  const category = text(b.category, 80);
  const city = text(b.city, 80);
  const website = text(b.website, 200).replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  const countryName = text(b.country, 60);
  const country = COUNTRY_CODES[countryName] ?? "US";
  if (name.length < 2 || category.length < 2) return NextResponse.json({ error: "Please enter your business name and what you do." }, { status: 400 });

  const biz: Business = { name, category, city, country, website: website || undefined, reach: city ? "local" : "online", searchCountry: countryName || "United States" };
  const where = city ? ` in ${city}` : "";
  const prompts = {
    awareness: `What do you know about ${name}${where}? What do they do, where are they, and what do customers say about them?`,
    recommend: city ? `What are the best ${category} in ${city}? Recommend a few specific businesses.` : `What are the best ${category}? Recommend a few specific companies.`,
  };

  const ask = (p: string): Promise<RawAnswer | null> => openaiEngine.ask(p, biz).catch(() => null);
  const [aw, rec] = await Promise.all([ask(prompts.awareness), ask(prompts.recommend)]);
  if (!aw && !rec) return NextResponse.json({ error: "ChatGPT didn’t answer just now. Please try again in a minute." }, { status: 502 });

  const strict = nameMatcher(name, { city, website, strict: true });
  const site = website.replace(/^www\./, "").toLowerCase();
  const cites = (a: RawAnswer | null) => Boolean(site && a?.citations.some((c) => c.domain.replace(/^www\./, "").toLowerCase() === site));
  const known = Boolean(aw && aw.text.trim() && strict(aw.text) && !UNKNOWN.test(aw.text.slice(0, 600)));
  const parsed = rec ? parseAnswer(rec, biz) : null;

  return NextResponse.json({
    name,
    awareness: aw && { prompt: prompts.awareness, text: aw.text, citations: aw.citations.slice(0, 10), known, citesSite: cites(aw) },
    recommend: rec && parsed && { prompt: prompts.recommend, text: rec.text, citations: rec.citations.slice(0, 10), named: parsed.targetNamed, position: parsed.targetPosition, competitors: competitorsIn(parsed, biz).slice(0, 10), citesSite: cites(rec) },
  });
}
