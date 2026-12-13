import { NextResponse, type NextRequest } from "next/server";
import { IntegrationError } from "@/lib/integrations/http";
import { readScoreInput, readScore, startScore } from "@/lib/shopify-app/score";
import { requireShop } from "@/lib/shopify-app/session";

// Start a free scan for the store.
export async function POST(req: NextRequest) {
  const auth = await requireShop(req);
  if ("response" in auth) return auth.response;
  const input = readScoreInput(await req.json().catch(() => null));
  if (!input) return NextResponse.json({ error: "Add your business name, type, city and country code (like US)." }, { status: 400 });
  try {
    return NextResponse.json(await startScore(auth.shop, input));
  } catch (e) {
    const msg = e instanceof IntegrationError ? e.message : "We couldn’t start the scan. Try again.";
    return NextResponse.json({ error: msg }, { status: e instanceof IntegrationError ? 429 : 500 });
  }
}

// Read the store's latest scan.
export async function GET(req: NextRequest) {
  const auth = await requireShop(req);
  if ("response" in auth) return auth.response;
  const score = await readScore(auth.shop);
  return NextResponse.json({ score });
}
