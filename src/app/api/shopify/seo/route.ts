import { NextResponse, type NextRequest } from "next/server";
import { IntegrationError } from "@/lib/integrations/http";
import { supabaseAdmin } from "@/lib/supabase/server";
import { imagesWithoutAlt, isMediaGid, isProductGid, productSnap, updateAlt, updateSeo } from "@/lib/shopify-app/products";
import { requireShop } from "@/lib/shopify-app/session";
import { assertUnderLimit, recordUse } from "@/lib/shopify-app/usage";
import { writeAltText, writeSeo } from "@/lib/shopify-app/writers";

export const maxDuration = 60;

const clip = (v: unknown, n: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, n) : "");

// AI SEO for one product. suggest: AI writes a search title and meta description (nothing changes in the store).
// apply: writes the merchant-approved text to Shopify and keeps the old text for undo. undo: puts it back.
export async function POST(req: NextRequest) {
  const auth = await requireShop(req);
  if ("response" in auth) return auth.response;
  const { shop, token } = auth;
  const body = (await req.json().catch(() => ({}))) as { action?: unknown; productId?: unknown; title?: unknown; description?: unknown; alts?: unknown };
  if (!isProductGid(body.productId)) return NextResponse.json({ error: "Pick a product first." }, { status: 400 });
  const productId = body.productId;
  const db = supabaseAdmin();

  try {
    if (body.action === "suggest") {
      await assertUnderLimit(shop, "seo");
      const product = await productSnap(shop, token, productId);
      const suggestion = await writeSeo(product);
      await recordUse(shop, "seo");
      return NextResponse.json({ suggestion, current: { title: product.seoTitle, description: product.seoDescription } });
    }

    if (body.action === "apply") {
      const title = clip(body.title, 70);
      const description = clip(body.description, 160);
      if (!title || !description) return NextResponse.json({ error: "Add a title and a description." }, { status: 400 });
      const product = await productSnap(shop, token, productId);
      await updateSeo(shop, token, productId, { title, description });
      await db.from("shopify_seo_changes").insert({
        shop,
        product_id: productId,
        before: { title: product.seoTitle, description: product.seoDescription },
        after: { title, description },
      });
      return NextResponse.json({ ok: true });
    }

    if (body.action === "undo") {
      const { data: last } = await db
        .from("shopify_seo_changes")
        .select("id, before")
        .eq("shop", shop)
        .eq("product_id", productId)
        .is("undone_at", null)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (!last) return NextResponse.json({ error: "There’s nothing to undo for this product." }, { status: 404 });
      const before = last.before as { title: string; description: string };
      await updateSeo(shop, token, productId, { title: before.title ?? "", description: before.description ?? "" });
      await db.from("shopify_seo_changes").update({ undone_at: new Date().toISOString() }).eq("id", last.id);
      return NextResponse.json({ ok: true });
    }

    // Alt text: the AI looks at each image that has none. Only empty alt text is filled, so nothing is overwritten.
    if (body.action === "alt-suggest") {
      const p = await imagesWithoutAlt(shop, token, productId);
      if (!p.images.length) return NextResponse.json({ images: [] });
      await assertUnderLimit(shop, "seo");
      const alts = await writeAltText(p, p.images.map((i) => i.url));
      await recordUse(shop, "seo");
      return NextResponse.json({ images: p.images.slice(0, alts.length).map((i, n) => ({ ...i, alt: alts[n] })) });
    }

    if (body.action === "alt-apply") {
      const media = (Array.isArray(body.alts) ? body.alts : [])
        .map((x) => (x && typeof x === "object" ? (x as { id?: unknown; alt?: unknown }) : {}))
        .filter((x) => isMediaGid(x.id) && clip(x.alt, 125))
        .map((x) => ({ id: x.id as string, alt: clip(x.alt, 125) }))
        .slice(0, 20);
      if (!media.length) return NextResponse.json({ error: "There’s no alt text to save." }, { status: 400 });
      // Only images that still have no alt text, so a merchant's own text is never replaced.
      const empty = new Set((await imagesWithoutAlt(shop, token, productId)).images.map((i) => i.id));
      const safe = media.filter((m) => empty.has(m.id));
      if (safe.length) await updateAlt(shop, token, productId, safe);
      return NextResponse.json({ ok: true, saved: safe.length });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (e) {
    console.error("shopify seo failed", e);
    return NextResponse.json({ error: e instanceof IntegrationError ? e.message : "Something went wrong. Try again." }, { status: e instanceof IntegrationError ? 422 : 500 });
  }
}
