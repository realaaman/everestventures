import { NextResponse, type NextRequest } from "next/server";
import { IntegrationError } from "@/lib/integrations/http";
import { startSubscription } from "@/lib/shopify-app/billing";
import { shopFromRequest } from "@/lib/shopify-app/session";
import { tokenFor } from "@/lib/shopify-app/store";

// Starts the paid subscription. The merchant approves the charge on Shopify's page.
export async function POST(req: NextRequest) {
  const shop = shopFromRequest(req);
  if (!shop) return NextResponse.json({ error: "login" }, { status: 401 });
  const token = await tokenFor(shop);
  if (!token) return NextResponse.json({ error: "install" }, { status: 401 });
  try {
    const url = await startSubscription(shop, token, `/shopify/app?shop=${encodeURIComponent(shop)}`);
    return NextResponse.json({ url });
  } catch (e) {
    const msg = e instanceof IntegrationError ? e.message : "Couldn’t start the subscription.";
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
