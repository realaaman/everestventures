import { NextResponse, type NextRequest } from "next/server";
import { IntegrationError } from "@/lib/integrations/http";
import { AI_LIMITS, PROXY_PREFIX } from "@/lib/shopify-app/config";
import { createPage, listPages } from "@/lib/shopify-app/pages";
import { isProductGid, productSnap } from "@/lib/shopify-app/products";
import { requireShop } from "@/lib/shopify-app/session";
import { assertUnderLimit, recordUse, usedThisMonth } from "@/lib/shopify-app/usage";
import { writePage } from "@/lib/shopify-app/writers";

export const maxDuration = 120;

export async function GET(req: NextRequest) {
  const auth = await requireShop(req);
  if ("response" in auth) return auth.response;
  const [pages, used] = await Promise.all([listPages(auth.shop), usedThisMonth(auth.shop, "page")]);
  return NextResponse.json({ pages, base: `https://${auth.shop}${PROXY_PREFIX}/p/`, used, limit: AI_LIMITS.page });
}

// Write a new landing page for a product with AI. It starts as a draft.
export async function POST(req: NextRequest) {
  const auth = await requireShop(req);
  if ("response" in auth) return auth.response;
  const body = (await req.json().catch(() => ({}))) as { productId?: unknown; notes?: unknown; accent?: unknown };
  if (!isProductGid(body.productId)) return NextResponse.json({ error: "Pick a product first." }, { status: 400 });
  try {
    await assertUnderLimit(auth.shop, "page");
    const product = await productSnap(auth.shop, auth.token, body.productId);
    const snap = {
      id: product.id,
      handle: product.handle,
      title: product.title,
      vendor: product.vendor,
      productType: product.productType,
      description: product.description,
      images: product.images,
      variants: product.variants,
      currency: product.currency,
      onlineStoreUrl: product.onlineStoreUrl,
    };
    const content = await writePage(snap, typeof body.notes === "string" ? body.notes : "");
    await recordUse(auth.shop, "page");
    const page = await createPage(auth.shop, snap, content, typeof body.accent === "string" ? body.accent : "");
    return NextResponse.json({ page });
  } catch (e) {
    console.error("shopify page write failed", e);
    return NextResponse.json({ error: e instanceof IntegrationError ? e.message : "We couldn’t write the page. Try again." }, { status: e instanceof IntegrationError ? 422 : 500 });
  }
}
