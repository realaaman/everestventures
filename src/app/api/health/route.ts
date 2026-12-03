import { NextResponse } from "next/server";
import { enginesForScan } from "@/lib/scan/engines";

// Which AI engines this deployment has keys for (yes/no only, never the keys),
// and whether scans would use sample answers.
export async function GET() {
  const { engines, sample } = enginesForScan();
  return NextResponse.json(
    { sample, engines: sample ? [] : engines.map((e) => e.id), places: Boolean(process.env.GOOGLE_PLACES_API_KEY) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
