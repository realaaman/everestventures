import { NextResponse, type NextRequest } from "next/server";
import { safeFetch, readJson } from "@/lib/integrations/http";
import { siteUrl } from "@/lib/env";
import { shopifyKeys } from "@/lib/shopify-app/config";
import { saveInstall } from "@/lib/shopify-app/store";
import { isShopDomain, verifyOAuthParams } from "@/lib/shopify-app/security";

// Shopify sends the merchant back here with a code. We check the request is genuine, swap the code for an access token and save it.
export async function GET(req: NextRequest) {
  const keys = shopifyKeys();
  if (!keys) return new NextResponse("Shopify app not configured yet.", { status: 503 });
  const sp = req.nextUrl.searchParams;
  if (!verifyOAuthParams(sp, keys.apiSecret)) return new NextResponse("We couldn’t verify that request from Shopify.", { status: 400 });

  const shop = (sp.get("shop") ?? "").toLowerCase();
  if (!isShopDomain(shop)) return new NextResponse("Bad store address.", { status: 400 });
  const state = sp.get("state");
  if (!state || state !== req.cookies.get("vb_shopify_state")?.value) return new NextResponse("Install expired. Start again from Shopify.", { status: 400 });
  const code = sp.get("code");
  if (!code) return new NextResponse("Missing code from Shopify.", { status: 400 });

  const res = await safeFetch(`https://${shop}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    // expiring=1 asks for an expiring offline token (with a refresh token), which Shopify requires.
    body: JSON.stringify({ client_id: keys.apiKey, client_secret: keys.apiSecret, code, expiring: 1 }),
  });
  const body = await readJson<{ access_token?: string; refresh_token?: string; expires_in?: number; scope?: string }>(res);
  if (!res.ok || !body?.access_token) return new NextResponse("Shopify didn’t finish the install. Try again.", { status: 502 });
  await saveInstall(shop, { access_token: body.access_token, refresh_token: body.refresh_token, expires_in: body.expires_in }, body.scope ?? "");

  const out = NextResponse.redirect(`${siteUrl()}/shopify/app?shop=${encodeURIComponent(shop)}`);
  out.cookies.set("vb_shopify_state", "", { path: "/api/shopify", maxAge: 0 });
  return out;
}
