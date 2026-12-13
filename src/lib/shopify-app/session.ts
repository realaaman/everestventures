import "server-only";
import { NextResponse } from "next/server";
import { SHOPIFY_SCOPES, shopifyKeys } from "./config";
import { hasScopes, verifySessionToken } from "./security";
import { scopesFor, tokenFor } from "./store";

/** The store the request is from, if it carries a valid App Bridge session token. */
export function shopFromRequest(req: Request): string | null {
  const m = /^Bearer (.+)$/.exec(req.headers.get("authorization") ?? "");
  const keys = shopifyKeys();
  if (!m || !keys) return null;
  try {
    return verifySessionToken(m[1], keys.apiKey, keys.apiSecret).shop;
  } catch {
    return null;
  }
}

/**
 * For app API routes: the signed-in store and a working Admin API token, or the response to send.
 * "install" tells the page to send the merchant through install again (also when new scopes are needed).
 */
export async function requireShop(req: Request): Promise<{ shop: string; token: string } | { response: NextResponse }> {
  const shop = shopFromRequest(req);
  if (!shop) return { response: NextResponse.json({ error: "login" }, { status: 401 }) };
  const token = await tokenFor(shop);
  if (!token) return { response: NextResponse.json({ error: "install" }, { status: 401 }) };
  if (!hasScopes(await scopesFor(shop), SHOPIFY_SCOPES)) return { response: NextResponse.json({ error: "install" }, { status: 401 }) };
  return { shop, token };
}
