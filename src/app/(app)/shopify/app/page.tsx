import type { Metadata } from "next";
import { ShopifyApp } from "@/components/shopify/shopify-app";
import { shopifyKeys } from "@/lib/shopify-app/config";

// App Bridge reads the app's API key from this meta tag; without it window.shopify is never set.
export function generateMetadata(): Metadata {
  const keys = shopifyKeys();
  return { title: "Visibloom", other: keys ? { "shopify-api-key": keys.apiKey } : {} };
}

// The embedded app Shopify loads inside the merchant's admin.
export default function Page() {
  return <ShopifyApp />;
}
