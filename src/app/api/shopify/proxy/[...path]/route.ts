import { NextResponse, type NextRequest } from "next/server";
import { shopifyKeys } from "@/lib/shopify-app/config";
import { isSlug } from "@/lib/shopify-app/page-content";
import { renderLive } from "@/lib/shopify-app/page-render";
import { publishedPage } from "@/lib/shopify-app/pages";
import { isShopDomain, verifyProxySignature } from "@/lib/shopify-app/security";

type Ctx = { params: Promise<{ path: string[] }> };

// Storefront requests through the Shopify app proxy: https://<store>/apps/visibloom/p/<slug>.
// Shopify signs every request; anything unsigned is refused. The reply is Liquid, which Shopify
// renders inside the store's theme.
export async function GET(req: NextRequest, { params }: Ctx) {
  const keys = shopifyKeys();
  const q = req.nextUrl.searchParams;
  if (!keys || !verifyProxySignature(q, keys.apiSecret)) return new NextResponse("Forbidden", { status: 403 });
  const shop = q.get("shop") ?? "";
  if (!isShopDomain(shop)) return new NextResponse("Forbidden", { status: 403 });

  const { path } = await params;
  const liquid = (body: string, status = 200) =>
    new NextResponse(body, { status, headers: { "Content-Type": "application/liquid; charset=utf-8", "Cache-Control": "no-store" } });

  if (path.length === 2 && path[0] === "p" && isSlug(path[1])) {
    const page = await publishedPage(shop, path[1]);
    if (page) return liquid(renderLive({ content: page.content, product: page.product, accent: page.accent, template: page.template }));
  }
  return liquid(`<div style="max-width:640px;margin:80px auto;padding:0 24px;text-align:center"><h1>Page not found</h1><p><a href="/">Back to the store</a></p></div>`, 404);
}
