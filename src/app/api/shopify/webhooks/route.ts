import { NextResponse, type NextRequest } from "next/server";
import { shopifyKeys } from "@/lib/shopify-app/config";
import { deleteShop, markUninstalled } from "@/lib/shopify-app/store";
import { isShopDomain, verifyWebhookHmac } from "@/lib/shopify-app/security";

// Every webhook (app/uninstalled and the three privacy topics) comes here, signed by Shopify.
// Visibloom keeps no customer personal data from stores, so the customer topics only acknowledge.
export async function POST(req: NextRequest) {
  const keys = shopifyKeys();
  if (!keys) return new NextResponse("Not configured", { status: 503 });
  const raw = await req.text();
  if (!verifyWebhookHmac(raw, req.headers.get("x-shopify-hmac-sha256"), keys.apiSecret)) return new NextResponse("Bad signature", { status: 401 });

  const topic = req.headers.get("x-shopify-topic") ?? "";
  const shop = (req.headers.get("x-shopify-shop-domain") ?? "").toLowerCase();
  if (isShopDomain(shop)) {
    if (topic === "app/uninstalled") await markUninstalled(shop);
    if (topic === "shop/redact") await deleteShop(shop);
  }
  return new NextResponse(null, { status: 200 });
}
