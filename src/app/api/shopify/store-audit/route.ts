import { NextResponse, type NextRequest } from "next/server";
import { IntegrationError } from "@/lib/integrations/http";
import { requireShop } from "@/lib/shopify-app/session";
import { auditStore, storeDomain } from "@/lib/shopify-app/store-audit";

export const maxDuration = 60;

// Read the live storefront the way AI crawlers do and report what helps or blocks AI visibility.
export async function POST(req: NextRequest) {
  const auth = await requireShop(req);
  if ("response" in auth) return auth.response;
  try {
    const { url } = await storeDomain(auth.shop, auth.token);
    return NextResponse.json({ audit: await auditStore(url) });
  } catch (e) {
    console.error("store audit failed", e);
    return NextResponse.json({ error: e instanceof IntegrationError ? e.message : "We couldn’t read your store right now. Try again in a minute." }, { status: 502 });
  }
}
