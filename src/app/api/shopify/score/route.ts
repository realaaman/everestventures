import { NextResponse, type NextRequest } from "next/server";
import { IntegrationError } from "@/lib/integrations/http";
import { readScoreInput, readScore, startScore } from "@/lib/shopify-app/score";
import { shopFromRequest } from "@/lib/shopify-app/session";
import { tokenFor } from "@/lib/shopify-app/store";

async function signedInShop(req: NextRequest) {
  const shop = shopFromRequest(req);
  if (!shop) return { error: NextResponse.json({ error: "login" }, { status: 401 }) };
  const token = await tokenFor(shop);
  if (!token) return { error: NextResponse.json({ error: "install" }, { status: 401 }) };
  return { shop };
}

// Start a free scan for the store.
export async function POST(req: NextRequest) {
  const auth = await signedInShop(req);
  if ("error" in auth) return auth.error;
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
  const auth = await signedInShop(req);
  if ("error" in auth) return auth.error;
  const score = await readScore(auth.shop);
  return NextResponse.json({ score });
}
