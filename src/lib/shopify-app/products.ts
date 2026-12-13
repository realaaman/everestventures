import "server-only";
import { IntegrationError } from "@/lib/integrations/http";
import { adminGraphql } from "./admin";
import type { ProductSnap } from "./page-content";
import { auditSeo } from "./seo-audit";

type Img = { id?: string; alt: string | null; image: { url: string } | null };
type RawProduct = {
  id: string;
  title: string;
  handle: string;
  status: string;
  vendor: string;
  productType: string;
  descriptionHtml: string;
  onlineStoreUrl: string | null;
  seo: { title: string | null; description: string | null };
  media: { nodes: Img[] };
  priceRangeV2: { minVariantPrice: { amount: string; currencyCode: string } };
};

const FIELDS = `
  id title handle status vendor productType descriptionHtml onlineStoreUrl
  seo { title description }
  media(first: 10) { nodes { ... on MediaImage { id alt image { url } } } }
  priceRangeV2 { minVariantPrice { amount currencyCode } }
`;

/** Product description HTML as plain text. */
export function htmlToText(html: string): string {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>|<\/(p|li|h\d|div)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")
    .trim();
}

const images = (p: RawProduct) => p.media.nodes.filter((m) => m.image?.url);

function summary(p: RawProduct) {
  const descriptionText = htmlToText(p.descriptionHtml ?? "");
  const imgs = images(p);
  const audit = auditSeo({ title: p.title, seoTitle: p.seo.title, seoDescription: p.seo.description, descriptionText, images: imgs.map((m) => ({ alt: m.alt })) });
  return {
    id: p.id,
    title: p.title,
    handle: p.handle,
    status: p.status,
    image: imgs[0]?.image?.url ?? null,
    price: p.priceRangeV2.minVariantPrice.amount,
    currency: p.priceRangeV2.minVariantPrice.currencyCode,
    seoTitle: p.seo.title ?? "",
    seoDescription: p.seo.description ?? "",
    words: descriptionText.split(/\s+/).filter(Boolean).length,
    seoScore: audit.score,
    issues: audit.issues,
  };
}
export type ProductSummary = ReturnType<typeof summary>;

/** Up to 50 products, newest edits first; `search` matches Shopify's product search syntax. */
export async function listProducts(shop: string, token: string, search = ""): Promise<ProductSummary[]> {
  const d = await adminGraphql<{ products: { nodes: RawProduct[] } }>(
    shop,
    token,
    `query($q: String) { products(first: 50, query: $q, sortKey: UPDATED_AT, reverse: true) { nodes { ${FIELDS} } } }`,
    { q: search.trim() ? search.trim().slice(0, 100) : null },
  );
  return d.products.nodes.map(summary);
}

export function isProductGid(v: unknown): v is string {
  return typeof v === "string" && /^gid:\/\/shopify\/Product\/\d+$/.test(v);
}

/** A product's id from its handle (the part of its link after /products/), or null if the store has none. */
export async function productIdByHandle(shop: string, token: string, handle: string): Promise<string | null> {
  const d = await adminGraphql<{ productByIdentifier: { id: string } | null }>(
    shop,
    token,
    `query($h: String!) { productByIdentifier(identifier: { handle: $h }) { id } }`,
    { h: handle },
  );
  return d.productByIdentifier?.id ?? null;
}

/** Everything a landing page needs about one product. */
export async function productSnap(shop: string, token: string, id: string): Promise<ProductSnap & { seoTitle: string; seoDescription: string; descriptionHtml: string }> {
  const d = await adminGraphql<{
    product: (RawProduct & { variants: { nodes: { id: string; title: string; price: string; availableForSale: boolean }[] } }) | null;
  }>(
    shop,
    token,
    `query($id: ID!) { product(id: $id) { ${FIELDS} variants(first: 30) { nodes { id title price availableForSale } } } }`,
    { id },
  );
  const p = d.product;
  if (!p) throw new IntegrationError("That product wasn’t found in your store.");
  return {
    id: p.id,
    handle: p.handle,
    title: p.title,
    vendor: p.vendor ?? "",
    productType: p.productType ?? "",
    description: htmlToText(p.descriptionHtml ?? "").slice(0, 6000),
    descriptionHtml: p.descriptionHtml ?? "",
    images: images(p).slice(0, 8).map((m) => ({ url: m.image!.url, alt: m.alt ?? "" })),
    variants: p.variants.nodes.map((v) => ({ id: v.id.split("/").pop() ?? "", title: v.title, price: v.price, available: v.availableForSale })),
    currency: p.priceRangeV2.minVariantPrice.currencyCode,
    onlineStoreUrl: p.onlineStoreUrl,
    seoTitle: p.seo.title ?? "",
    seoDescription: p.seo.description ?? "",
  };
}

/** Write the search title and meta description the merchant approved. */
export async function updateSeo(shop: string, token: string, id: string, seo: { title: string; description: string }) {
  const d = await adminGraphql<{ productUpdate: { product: { id: string } | null; userErrors: { field: string[] | null; message: string }[] } }>(
    shop,
    token,
    `mutation($product: ProductUpdateInput!) { productUpdate(product: $product) { product { id } userErrors { field message } } }`,
    { product: { id, seo } },
  );
  const errs = d.productUpdate.userErrors;
  if (errs.length) throw new IntegrationError(`Shopify said: ${errs.map((e) => e.message).join("; ")}`);
}

/** The product's images that have no alt text yet. */
export async function imagesWithoutAlt(shop: string, token: string, id: string): Promise<{ title: string; productType: string; images: { id: string; url: string }[] }> {
  const d = await adminGraphql<{ product: { title: string; productType: string; media: { nodes: Img[] } } | null }>(
    shop,
    token,
    `query($id: ID!) { product(id: $id) { title productType media(first: 20) { nodes { ... on MediaImage { id alt image { url } } } } } }`,
    { id },
  );
  const p = d.product;
  if (!p) throw new IntegrationError("That product wasn’t found in your store.");
  return {
    title: p.title,
    productType: p.productType ?? "",
    images: p.media.nodes.filter((m) => m.id && m.image?.url && !(m.alt ?? "").trim()).map((m) => ({ id: m.id!, url: m.image!.url })),
  };
}

export function isMediaGid(v: unknown): v is string {
  return typeof v === "string" && /^gid:\/\/shopify\/MediaImage\/\d+$/.test(v);
}

/** Set alt text on a product's images (only ones that were empty; nothing the merchant wrote is replaced). */
export async function updateAlt(shop: string, token: string, productId: string, media: { id: string; alt: string }[]) {
  const d = await adminGraphql<{ productUpdateMedia: { mediaUserErrors: { message: string }[] } }>(
    shop,
    token,
    `mutation($productId: ID!, $media: [UpdateMediaInput!]!) { productUpdateMedia(productId: $productId, media: $media) { mediaUserErrors { field message } } }`,
    { productId, media },
  );
  const errs = d.productUpdateMedia.mediaUserErrors;
  if (errs.length) throw new IntegrationError(`Shopify said: ${errs.map((e) => e.message).join("; ")}`);
}
