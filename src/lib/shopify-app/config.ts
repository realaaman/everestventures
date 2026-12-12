// Shopify app settings. The API key and secret come from the Partner dashboard
// (Apps → Visibloom → Client credentials). They're set in Vercel, never committed.

export const SHOPIFY_API_VERSION = process.env.SHOPIFY_API_VERSION || "2026-10";

export function shopifyKeys() {
  const apiKey = (process.env.SHOPIFY_API_KEY ?? "").trim();
  const apiSecret = (process.env.SHOPIFY_API_SECRET ?? "").trim();
  return apiKey && apiSecret ? { apiKey, apiSecret } : null;
}

/** Scopes requested at install. Keep this in step with shopify.app.toml. */
export const SHOPIFY_SCOPES = process.env.SHOPIFY_SCOPES ?? "";

/** The one plan sold through the Shopify App Store. Billed by Shopify, not Authorize.net. */
export const SHOPIFY_PLAN = { name: "Visibloom", price: 49, currency: "USD", interval: "EVERY_30_DAYS" as const };
