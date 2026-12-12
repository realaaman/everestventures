import { NextResponse, type NextRequest } from "next/server";
import { IntegrationError } from "@/lib/integrations/http";
import { isSubscribed } from "@/lib/shopify-app/billing";
import { SHOPIFY_PLAN } from "@/lib/shopify-app/config";
import { shopFromRequest } from "@/lib/shopify-app/session";
import { tokenFor } from "@/lib/shopify-app/store";

// The embedded app asks: which store is this, and is it subscribed?
export async function GET(req: NextRequest) {
  const shop = shopFromRequest(req);
  if (!shop) return NextResponse.json({ error: "login" }, { status: 401 });
  const token = await tokenFor(shop);
  if (!token) return NextResponse.json({ error: "install" }, { status: 401 });
  try {
    const subscribed = await isSubscribed(shop, token);
    return NextResponse.json({ shop, subscribed, plan: SHOPIFY_PLAN.name, price: SHOPIFY_PLAN.price });
  } catch (e) {
    const msg = e instanceof IntegrationError ? e.message : "Couldn’t check the subscription.";
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
