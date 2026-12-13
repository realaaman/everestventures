import "server-only";
import { randomBytes } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/server";
import { cleanContent, isAccent, isTemplate, makeSlug, type PageContent, type ProductSnap, type Template } from "./page-content";

export type PageRow = {
  id: string;
  shop: string;
  slug: string;
  product_id: string;
  product: ProductSnap;
  content: PageContent;
  accent: string;
  template: Template;
  status: "draft" | "published";
  created_at: string;
  updated_at: string;
  published_at: string | null;
};

const COLS = "id, shop, slug, product_id, product, content, accent, template, status, created_at, updated_at, published_at";

export async function createPage(shop: string, product: ProductSnap, content: PageContent, accent: string, template: Template = "showcase"): Promise<PageRow> {
  const { data, error } = await supabaseAdmin()
    .from("shopify_pages")
    .insert({
      shop,
      slug: makeSlug(product.handle, randomBytes(3).toString("hex")),
      product_id: product.id,
      product,
      content,
      accent: isAccent(accent) ? accent : "#F2641E",
      template,
    })
    .select(COLS)
    .single();
  if (error) throw new Error(error.message);
  return data as PageRow;
}

export async function listPages(shop: string) {
  const { data } = await supabaseAdmin().from("shopify_pages").select(COLS).eq("shop", shop).order("updated_at", { ascending: false }).limit(100);
  return ((data ?? []) as PageRow[]).map((p) => ({
    id: p.id,
    slug: p.slug,
    headline: p.content.headline,
    productTitle: p.product.title,
    image: p.product.images[0]?.url ?? null,
    status: p.status,
    template: p.template,
    updatedAt: p.updated_at,
  }));
}

export async function getPage(shop: string, id: string): Promise<PageRow | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await supabaseAdmin().from("shopify_pages").select(COLS).eq("shop", shop).eq("id", id).maybeSingle();
  return (data as PageRow | null) ?? null;
}

/** Save editor changes. Only copy, accent and status can change. */
export async function updatePage(shop: string, id: string, patch: { content?: unknown; accent?: unknown; status?: unknown; template?: unknown }): Promise<PageRow | null> {
  const row: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (patch.content !== undefined) row.content = cleanContent(patch.content);
  if (isAccent(patch.accent)) row.accent = patch.accent;
  if (isTemplate(patch.template)) row.template = patch.template;
  if (patch.status === "draft" || patch.status === "published") {
    row.status = patch.status;
    if (patch.status === "published") row.published_at = new Date().toISOString();
  }
  const { data } = await supabaseAdmin().from("shopify_pages").update(row).eq("shop", shop).eq("id", id).select(COLS).maybeSingle();
  return (data as PageRow | null) ?? null;
}

export async function deletePage(shop: string, id: string) {
  await supabaseAdmin().from("shopify_pages").delete().eq("shop", shop).eq("id", id);
}

/** A published page, for the storefront. */
export async function publishedPage(shop: string, slug: string): Promise<PageRow | null> {
  const { data } = await supabaseAdmin().from("shopify_pages").select(COLS).eq("shop", shop).eq("slug", slug).eq("status", "published").maybeSingle();
  return (data as PageRow | null) ?? null;
}
