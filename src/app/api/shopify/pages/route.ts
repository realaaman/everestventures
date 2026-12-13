import { NextResponse, type NextRequest } from "next/server";
import { IntegrationError } from "@/lib/integrations/http";
import { AI_LIMITS, PROXY_PREFIX } from "@/lib/shopify-app/config";
import { handleFromInput, isTemplate } from "@/lib/shopify-app/page-content";
import { createPage, listPages } from "@/lib/shopify-app/pages";
import { isProductGid, productIdByHandle, productSnap } from "@/lib/shopify-app/products";
import { requireShop } from "@/lib/shopify-app/session";
import { assertUnderLimit, recordUse, usedThisMonth } from "@/lib/shopify-app/usage";
import { writePage } from "@/lib/shopify-app/writers";

export const maxDuration = 120;

export async function GET(req: NextRequest) {
  const auth = await requireShop(req);
  if ("response" in auth) return auth.response;
  const [pages, used, edits] = await Promise.all([listPages(auth.shop), usedThisMonth(auth.shop, "page"), usedThisMonth(auth.shop, "edit")]);
  return NextResponse.json({ pages, base: `https://${auth.shop}${PROXY_PREFIX}/p/`, used, limit: AI_LIMITS.page, edits, editLimit: AI_LIMITS.edit });
}

/**
 * Write a new page for a product with AI. It starts as a draft.
 * The product comes from `productId`, or from `productUrl` (a link to the store's own product, or its handle).
 * The answer streams one JSON object per line: {stage} as each step starts, then {page} or {error}.
 */
export async function POST(req: NextRequest) {
  const auth = await requireShop(req);
  if ("response" in auth) return auth.response;
  const body = (await req.json().catch(() => ({}))) as { productId?: unknown; productUrl?: unknown; notes?: unknown; accent?: unknown; template?: unknown };
  const handle = isProductGid(body.productId) ? null : handleFromInput(body.productUrl);
  if (!isProductGid(body.productId) && !handle) return NextResponse.json({ error: "Pick a product, or paste a link to one of your products." }, { status: 400 });
  const template = isTemplate(body.template) ? body.template : "showcase";
  const notes = typeof body.notes === "string" ? body.notes : "";
  const accent = typeof body.accent === "string" ? body.accent : "";
  const { shop, token } = auth;

  const enc = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(ctrl) {
      const send = (o: unknown) => ctrl.enqueue(enc.encode(JSON.stringify(o) + "\n"));
      try {
        await assertUnderLimit(shop, "page");
        send({ stage: "product" });
        const id = isProductGid(body.productId) ? body.productId : await productIdByHandle(shop, token, handle!);
        if (!id) throw new IntegrationError("We couldn’t find that product in your store. Check the link, or pick it from the list.");
        const product = await productSnap(shop, token, id);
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
        send({ stage: "copy", product: { title: snap.title, image: snap.images[0]?.url ?? null } });
        const content = await writePage(snap, notes, template);
        await recordUse(shop, "page");
        send({ stage: "design" });
        const page = await createPage(shop, snap, content, accent, template);
        send({ stage: "done", page });
      } catch (e) {
        console.error("shopify page write failed", e);
        send({ error: e instanceof IntegrationError ? e.message : "We couldn’t write the page. Try again." });
      } finally {
        ctrl.close();
      }
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
}
