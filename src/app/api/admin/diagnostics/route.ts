import { NextResponse, connection } from "next/server";
import { currentAdmin } from "@/lib/admin";
import { businessProvider, placesConfigured } from "@/lib/scan/business";
import { enginesForScan } from "@/lib/scan/engines";
import type { Business } from "@/lib/scan/types";

export const maxDuration = 120;

// Asks every AI engine one small question and Google Places one search, and
// reports what each said (errors in full, keys never), so a failing key is obvious.
export async function GET() {
  await connection();
  if (!(await currentAdmin())) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const b: Business = { name: "Test Coffee", category: "Coffee shop", city: "Austin", region: "TX", country: "US" };
  const { engines, sample } = enginesForScan();
  const results = await Promise.all(
    engines.map(async (e) => {
      const t = Date.now();
      try {
        const r = await Promise.race([
          e.ask("What are two good coffee shops in Austin, TX? One line each.", b),
          new Promise<never>((_, no) => setTimeout(() => no(new Error("No answer within 90 seconds")), 90_000)),
        ]);
        return { engine: e.id, ok: Boolean(r.text?.trim()), ms: Date.now() - t, model: r.model, sample: r.text.slice(0, 160) };
      } catch (err) {
        return { engine: e.id, ok: false, ms: Date.now() - t, error: (err instanceof Error ? err.message : String(err)).replace(/(key|token)=[^&\s]+/gi, "$1=…").slice(0, 400) };
      }
    }),
  );
  let places: { ok: boolean; error?: string; found?: number } = { ok: false, error: "GOOGLE_PLACES_API_KEY is not set" };
  if (placesConfigured()) {
    try {
      const found = await businessProvider().search("coffee Austin TX");
      places = { ok: found.length > 0, found: found.length };
      if (found[0]) await businessProvider().details(found[0].placeId);
    } catch (err) {
      places = { ok: false, error: (err instanceof Error ? err.message : String(err)).slice(0, 400) };
    }
  }
  return NextResponse.json({ sample, engines: results, places }, { headers: { "Cache-Control": "no-store" } });
}
