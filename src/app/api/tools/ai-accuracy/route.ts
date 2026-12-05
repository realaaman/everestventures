import { NextResponse, type NextRequest } from "next/server";
import { COUNTRY_CODES } from "@/lib/geo/config";
import { openaiEngine } from "@/lib/scan/engines/openai";
import { scanWebsite } from "@/lib/scan/website";
import type { Business } from "@/lib/scan/types";
import { aiConfigured, arr, obj, str, structured } from "@/lib/sites/ai";
import { body, publicDomain, text, throttle } from "@/lib/tools/server/gate";

// What does ChatGPT say about a business, is it right, and how does it sound?
// Asks ChatGPT (with web search) about the business by name, reads the
// business's own website, then Claude checks each claim against the site and
// the owner's facts and reads the tone. Claims are never marked wrong without
// evidence: anything the sources don't cover is "can't verify".

type Claim = { claim: string; status: "matches" | "conflicts" | "unverified"; evidence: string };
type Review = { known: boolean; sentiment: "positive" | "mixed" | "neutral" | "negative" | "unknown"; summary: string; descriptors: string[]; claims: Claim[]; fixes: string[] };

const SYSTEM = `You check what an AI assistant said about a business against the business's own facts.
Input: the AI's answer, text from the business's website, and optional facts from the owner.
1. "known": true if the answer clearly describes this specific business; false if it says it has no information or describes a different business.
2. "claims": list each specific factual claim the answer makes about this business (services, location, hours, prices, people, history, ratings, specialties), max 12. For each, "status":
   - "matches" if the website or owner facts support it,
   - "conflicts" ONLY if the website or owner facts clearly say something different (quote both briefly in "evidence"),
   - "unverified" if the sources don't cover it.
   Never mark a claim as conflicting without clear evidence from the sources.
3. "sentiment": overall tone of the answer toward the business: positive, mixed, neutral, negative, or unknown (if not known).
4. "summary": 1-2 sentences on how the AI describes the business.
5. "descriptors": up to 8 short words or phrases the answer uses to describe the business (e.g. "family-friendly", "pricey"), taken from the answer.
6. "fixes": up to 5 specific, practical actions for the owner (e.g. correct the hours on the website and Google profile), based only on what you found.`;

const SCHEMA = obj({
  known: { type: "boolean", description: "Whether the answer describes this business" },
  sentiment: { type: "string", enum: ["positive", "mixed", "neutral", "negative", "unknown"], description: "Overall tone" },
  summary: str("How the AI describes the business"),
  descriptors: arr(str("A word or phrase"), "Descriptors used"),
  claims: arr(obj({ claim: str("The claim, short"), status: { type: "string", enum: ["matches", "conflicts", "unverified"] }, evidence: str("Evidence from the sources, short") }), "Claims"),
  fixes: arr(str("An action"), "Fixes"),
});

export async function POST(req: NextRequest) {
  const limited = await throttle(req, 5);
  if (limited) return limited;
  if (!openaiEngine.available() || !aiConfigured()) return NextResponse.json({ error: "This check isn’t available right now. Please try again later." }, { status: 503 });
  const b = await body(req);
  const name = text(b.name, 120);
  const category = text(b.category, 80);
  const city = text(b.city, 80);
  const facts = text(b.facts, 1500);
  const countryName = text(b.country, 60);
  if (name.length < 2) return NextResponse.json({ error: "Please enter your business name." }, { status: 400 });
  let domain = "";
  if (text(b.website, 200)) {
    const d = await publicDomain(b.website);
    if ("error" in d) return d.error;
    domain = d.domain;
  }
  if (!domain && !facts) return NextResponse.json({ error: "Add your website or a few facts, so we have something to check against." }, { status: 400 });

  const biz: Business = { name, category: category || "business", city, country: COUNTRY_CODES[countryName] ?? "US", website: domain || undefined, reach: city ? "local" : "online", searchCountry: countryName || "United States" };
  const prompt = `What do you know about ${name}${category ? `, the ${category}` : ""}${city ? ` in ${city}` : ""}? Tell me what they offer, where they are, their hours, prices if known, and what customers say about them.`;

  const [answer, scan] = await Promise.all([openaiEngine.ask(prompt, biz).catch(() => null), domain ? scanWebsite(domain, 5, { deadlineMs: 15_000 }).catch(() => null) : Promise.resolve(null)]);
  if (!answer?.text.trim()) return NextResponse.json({ error: "ChatGPT didn’t answer just now. Please try again in a minute." }, { status: 502 });
  const site = (scan?.pages ?? []).map((p) => `${p.title}\n${p.text.slice(0, 2000)}`).join("\n\n").slice(0, 8000);

  const brief = [`Business: ${name}${category ? ` (${category})` : ""}${city ? `, ${city}` : ""}`, `AI answer to check:\n${answer.text.slice(0, 6000)}`, site && `Text from the business's website:\n${site}`, facts && `Facts from the owner:\n${facts}`].filter(Boolean).join("\n\n");
  try {
    const r = await structured<Review>(SYSTEM, brief, SCHEMA, "low");
    const claims = r.known ? r.claims.slice(0, 12) : [];
    return NextResponse.json({
      name,
      prompt,
      answer: answer.text,
      citations: answer.citations.slice(0, 10),
      readSite: Boolean(site),
      known: r.known,
      sentiment: r.known ? r.sentiment : "unknown",
      summary: r.summary,
      descriptors: r.known ? r.descriptors.slice(0, 8) : [],
      claims,
      counts: { matches: claims.filter((c) => c.status === "matches").length, conflicts: claims.filter((c) => c.status === "conflicts").length, unverified: claims.filter((c) => c.status === "unverified").length },
      fixes: r.fixes.slice(0, 5),
    });
  } catch {
    return NextResponse.json({ error: "We couldn’t check the answer just now. Please try again in a minute." }, { status: 502 });
  }
}
