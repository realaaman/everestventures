import { NextResponse, type NextRequest } from "next/server";
import { placesConfigured } from "@/lib/scan/business";
import { GbpError, gbpAudit } from "@/lib/growth/gbp";
import { body, text, throttle } from "@/lib/tools/server/gate";

// Free Google Business Profile audit (see lib/growth/gbp.ts).

export async function POST(req: NextRequest) {
  const limited = await throttle(req, 10);
  if (limited) return limited;
  if (!placesConfigured()) return NextResponse.json({ error: "This tool isn’t available right now. Please try again later." }, { status: 503 });
  const placeId = text((await body(req)).placeId, 300);
  if (!/^[A-Za-z0-9_-]{10,}$/.test(placeId)) return NextResponse.json({ error: "Please pick your business from the list." }, { status: 400 });
  try {
    return NextResponse.json(await gbpAudit(placeId));
  } catch (e) {
    if (e instanceof GbpError) return NextResponse.json({ error: e.message }, { status: 502 });
    throw e;
  }
}
