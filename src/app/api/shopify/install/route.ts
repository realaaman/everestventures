import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { siteUrl } from "@/lib/env";
import { SHOPIFY_SCOPES, shopifyKeys } from "@/lib/shopify-app/config";
import { isShopDomain } from "@/lib/shopify-app/security";

// Starts the install: sends the merchant to Shopify to approve the app, with a state cookie we check on the way back.
export async function GET(req: NextRequest) {
  const keys = shopifyKeys();
  if (!keys) return new NextResponse("Shopify app not configured yet.", { status: 503 });
  const shop = (req.nextUrl.searchParams.get("shop") ?? "").toLowerCase();
  if (!isShopDomain(shop)) return new NextResponse("Open Visibloom from your Shopify admin.", { status: 400 });

  const state = randomBytes(16).toString("hex");
  const url = new URL(`https://${shop}/admin/oauth/authorize`);
  url.searchParams.set("client_id", keys.apiKey);
  url.searchParams.set("scope", SHOPIFY_SCOPES);
  url.searchParams.set("redirect_uri", `${siteUrl()}/api/shopify/callback`);
  url.searchParams.set("state", state);

  const res = NextResponse.redirect(url);
  res.cookies.set("vb_shopify_state", state, { httpOnly: true, secure: true, sameSite: "lax", path: "/api/shopify", maxAge: 600 });
  return res;
}
