import { NextResponse, type NextRequest } from "next/server";
import { businessProvider, placesConfigured, queryFromInput, type BusinessMatch } from "@/lib/scan/business";
import { normalize } from "@/lib/scan/names";
import { phoneDigits, readIdentity } from "@/lib/scan/website";

// Find a business from a name, a Google Maps or Yelp link, or its website.
// For a website we read the site itself (name, city, phone from its markup or
// title) and look that up on Google; if it has no Google profile, the visitor
// can still scan it from the website alone.
export async function GET(req: NextRequest) {
  const input = (req.nextUrl.searchParams.get("q") ?? "").slice(0, 300).trim();
  if (input.length < 2) return NextResponse.json({ matches: [] });
  try {
    const { query, website } = await queryFromInput(input);
    const provider = businessProvider();
    if (!website) {
      return NextResponse.json({ matches: await provider.search(query), sample: !placesConfigured() });
    }

    const site = await readIdentity(website);
    const id = site?.identity ?? {};
    const tries = [
      id.name && [id.name, id.street, id.city, id.region].filter(Boolean).join(" "),
      id.name && id.city && `${id.name} ${id.city}`,
      id.phone,
      id.name,
      query,
    ].filter((q, i, a): q is string => Boolean(q) && a.indexOf(q) === i);
    // Only listings that are plausibly this business: most of the site's name
    // words appear in the listing's name (Google search is fuzzy).
    const words = (n: string) => normalize(n).split(" ").filter((w) => w.length > 2);
    const siteWords = words(id.name ?? query);
    const plausible = (m: BusinessMatch) => {
      const mw = new Set(words(m.name));
      const hit = siteWords.filter((w) => mw.has(w)).length;
      return siteWords.length > 0 && hit / siteWords.length >= 0.6;
    };
    let matches: BusinessMatch[] = [];
    for (const q of tries) {
      const found = await provider.search(q);
      // A phone search pins the business even if the names differ.
      matches = q === id.phone && phoneDigits(q).length === 10 ? found.slice(0, 2) : found.filter(plausible);
      if (matches.length) break;
    }
    return NextResponse.json({
      matches: matches.slice(0, 5),
      website: site?.origin ?? website,
      siteBusiness: site
        ? { name: id.name ?? "", category: id.category ?? "", city: id.city ?? "", region: id.region ?? "", reachable: Boolean(site.title !== undefined) }
        : { name: "", category: "", city: "", region: "", reachable: false },
      sample: !placesConfigured(),
    });
  } catch (e) {
    console.error("business search failed", e);
    return NextResponse.json({ error: "Search is unavailable right now. Please try again." }, { status: 502 });
  }
}
