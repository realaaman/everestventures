import { NextResponse, type NextRequest } from "next/server";
import { scanWebsite, USER_AGENT } from "@/lib/scan/website";
import { body, publicDomain, throttle } from "@/lib/tools/server/gate";

// llms.txt generator: read the site, then hand back its pages grouped and
// summarised so the page can assemble an llms.txt the visitor can edit.

const GROUPS: [string, RegExp][] = [
  ["Services", /service|treatment|what-we-do|solutions|practice|product|menu|pricing|price|cost|plans?\b/i],
  ["About", /about|team|story|who-we-are|careers|press/i],
  ["Help", /faq|help|support|questions|guide|how-to/i],
  ["Locations", /location|areas?-served|area|city|near|directions/i],
  ["Contact", /contact|book|appointment|quote|get-started/i],
  ["Articles", /blog|news|article|resources|insights|posts?\//i],
];

const clean = (s: string) => s.replace(/\s+/g, " ").trim();
function summary(p: { description: string; text: string }) {
  const d = clean(p.description);
  if (d.length >= 40) return d.slice(0, 200);
  const first = clean(p.text).match(/[^.!?]{40,200}[.!?]/)?.[0];
  return first ? clean(first) : d;
}

export async function POST(req: NextRequest) {
  const limited = await throttle(req, 12);
  if (limited) return limited;
  const d = await publicDomain((await body(req)).domain);
  if ("error" in d) return d.error;

  const scan = await scanWebsite(d.domain, 30, { deadlineMs: 20_000 });
  if (!scan.pages.length) return NextResponse.json({ error: scan.error ?? "We couldn’t read that website." }, { status: 422 });

  let existing: string | null = null;
  try {
    const r = await fetch(`${scan.origin}/llms.txt`, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(5000) });
    if (r.ok && !/html/i.test(r.headers.get("content-type") ?? "")) existing = (await r.text()).slice(0, 20_000);
  } catch {}

  const home = scan.pages[0];
  const pages = scan.pages.slice(1).map((p) => {
    const path = new URL(p.url).pathname;
    const group = GROUPS.find(([, re]) => re.test(path))?.[0] ?? "Pages";
    const title = clean(p.h1[0] || p.title.split(/\s[|–—-]\s/)[0] || path).slice(0, 90);
    return { url: p.url, title, summary: summary(p), group, words: p.words };
  });

  const id = scan.identity;
  return NextResponse.json({
    origin: scan.origin,
    name: scan.businessName ?? id.name ?? new URL(scan.origin).hostname,
    description: summary(home) || id.description || "",
    facts: {
      category: id.category ?? null,
      phone: id.phone ?? null,
      address: [id.street, id.city, id.region, id.postalCode].filter(Boolean).join(", ") || null,
      services: scan.services,
    },
    pages,
    existing,
  });
}
