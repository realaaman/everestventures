import { NextResponse, type NextRequest } from "next/server";
import { requester, researchThrottled } from "@/lib/scan/access";
import { cleanDomain } from "@/lib/scan/research";
import { scanWebsite } from "@/lib/scan/website";
import { aiConfigured, suggestPrompts } from "@/lib/geo/ai";
import { COUNTRY_CODES, LANGUAGES } from "@/lib/geo/config";
import { isSafeHost } from "@/lib/geo/safe-url";

// Prompt ideas from what the website says. They're suggestions to choose from,
// not measured search demand.
export async function POST(req: NextRequest) {
  if (!aiConfigured()) return NextResponse.json({ error: "Suggestions aren’t available right now. You can still type your own prompts." }, { status: 503 });
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const domain = cleanDomain(typeof body.domain === "string" ? body.domain.slice(0, 300) : "");
  if (!domain || !domain.includes(".")) return NextResponse.json({ error: "Enter your website first." }, { status: 400 });
  const r = await requester(req);
  if (researchThrottled(r, 6)) return NextResponse.json({ error: "Too many suggestion requests. Please wait a little and try again." }, { status: 429 });
  if (!(await isSafeHost(domain))) return NextResponse.json({ error: "We couldn’t find a public website at that address." }, { status: 400 });
  const country = typeof body.country === "string" && COUNTRY_CODES[body.country] ? body.country : "United States";
  const language = LANGUAGES.find((l) => l.name === body.language)?.name ?? "English";
  const scan = await scanWebsite(domain, 4, { deadlineMs: 10_000, reach: "online" }).catch(() => null);
  if (!scan?.pages.length) return NextResponse.json({ error: "We couldn’t read that website, so we can’t suggest prompts. Type your own instead." }, { status: 422 });
  try {
    const out = await suggestPrompts(
      {
        domain,
        title: scan.pages[0].title,
        description: scan.identity.description ?? scan.pages[0].description,
        services: scan.services,
        city: scan.identity.city,
        text: scan.pages.map((p) => p.text).join("\n").slice(0, 5000),
      },
      country,
      language,
    );
    return NextResponse.json({ business: out.business, brand: scan.identity.name ?? scan.businessName ?? null, suggestions: out.suggestions.slice(0, 10) });
  } catch (e) {
    console.error("geo suggest failed", e);
    return NextResponse.json({ error: "We couldn’t write suggestions just now. Type your own prompts instead." }, { status: 502 });
  }
}
