import { NextResponse, type NextRequest } from "next/server";
import { IntegrationError } from "@/lib/integrations/http";
import { listProducts } from "@/lib/shopify-app/products";
import { requireShop } from "@/lib/shopify-app/session";

// The store's products with their AI SEO audit.
export async function GET(req: NextRequest) {
  const auth = await requireShop(req);
  if ("response" in auth) return auth.response;
  try {
    const products = await listProducts(auth.shop, auth.token, req.nextUrl.searchParams.get("q") ?? "");
    return NextResponse.json({ products });
  } catch (e) {
    return NextResponse.json({ error: e instanceof IntegrationError ? e.message : "Couldn’t load your products." }, { status: 502 });
  }
}
