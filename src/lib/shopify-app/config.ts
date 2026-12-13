// Shopify app settings. The API key and secret come from the Partner dashboard
// (Apps → Visibloom → Client credentials). They're set in Vercel, never committed.

export const SHOPIFY_API_VERSION = process.env.SHOPIFY_API_VERSION || "2026-10";

export function shopifyKeys() {
  const apiKey = (process.env.SHOPIFY_API_KEY ?? "").trim();
  const apiSecret = (process.env.SHOPIFY_API_SECRET ?? "").trim();
  return apiKey && apiSecret ? { apiKey, apiSecret } : null;
}

/** Scopes requested at install. Keep this in step with shopify.app.toml. */
export const SHOPIFY_SCOPES = process.env.SHOPIFY_SCOPES || "read_products,write_products";

/** Where published landing pages live on the store: https://<store>/apps/visibloom/p/<slug>. */
export const PROXY_PREFIX = "/apps/visibloom";

/** AI usage per store, per rolling 30 days. Keeps AI cost bounded while billing is in test. */
export const AI_LIMITS = { page: 20, seo: 100, edit: 300 } as const;

/** The one plan sold through the Shopify App Store. Billed by Shopify, not Authorize.net. */
export const SHOPIFY_PLAN = { name: "Visibloom", price: 49, currency: "USD", interval: "EVERY_30_DAYS" as const };
