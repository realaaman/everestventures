import { NextResponse, type NextRequest } from "next/server";
import { businessProvider, placesConfigured, queryFromInput } from "@/lib/scan/business";

// Find a business from a name, a Google Maps link, or a website.
export async function GET(req: NextRequest) {
  const input = (req.nextUrl.searchParams.get("q") ?? "").slice(0, 300).trim();
  if (input.length < 2) return NextResponse.json({ matches: [] });
  try {
    const { query, website } = await queryFromInput(input);
    const matches = await businessProvider().search(query);
    return NextResponse.json({ matches, website, sample: !placesConfigured() });
  } catch (e) {
    console.error("business search failed", e);
    return NextResponse.json({ error: "Search is unavailable right now. Please try again." }, { status: 502 });
  }
}
