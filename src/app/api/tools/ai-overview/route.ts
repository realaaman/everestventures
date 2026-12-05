import { NextResponse, type NextRequest } from "next/server";
import { LANGUAGES } from "@/lib/geo/config";
import { googleAioEngine } from "@/lib/scan/engines/google-aio";
import { cleanDomain } from "@/lib/scan/research";
import { body, text, throttle } from "@/lib/tools/server/gate";

// AI Overview checker: one live Google search (mobile, chosen country and
// language) and whether it shows an AI Overview, what it says, which pages it
// links, and whether one of them is the visitor's site.

export async function POST(req: NextRequest) {
  const limited = await throttle(req, 10);
  if (limited) return limited;
  if (!googleAioEngine.available()) return NextResponse.json({ error: "This check isn’t available right now. Please try again later." }, { status: 503 });
  const b = await body(req);
  const keyword = text(b.keyword, 160);
  const country = text(b.country, 60) || "United States";
  const language = LANGUAGES.find((l) => l.name === text(b.language, 30)) ?? LANGUAGES[0];
  const domain = cleanDomain(text(b.domain, 200)) ?? "";
  if (keyword.length < 3) return NextResponse.json({ error: "Please enter a search, like “best dentist in Austin”." }, { status: 400 });

  try {
    const a = await googleAioEngine.ask(keyword, { name: "", category: "", city: "", country: "US", searchCountry: country, languageCode: language.code });
    const bare = (d: string) => d.replace(/^www\./, "").toLowerCase();
    const site = domain ? bare(domain) : "";
    const sources = a.citations.map((c) => ({ ...c, yours: Boolean(site) && (bare(c.domain) === site || bare(c.domain).endsWith(`.${site}`)) }));
    const domains = [...new Set(a.citations.map((c) => bare(c.domain)))];
    return NextResponse.json({
      keyword,
      country,
      language: language.name,
      shown: !a.noAnswer && Boolean(a.text.trim()),
      text: a.text,
      sources,
      domains,
      cited: sources.some((s) => s.yours),
      position: site ? domains.indexOf(site) + 1 || null : null,
      checkedAt: new Date().toISOString(),
    });
  } catch (e) {
    console.error("ai-overview tool failed:", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "Google didn’t respond just now. Please try again in a minute." }, { status: 502 });
  }
}
