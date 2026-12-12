import { BookCallModal } from "@/components/booking/book-call-modal";
import type { Metadata } from "next";
import { siteUrl } from "@/lib/env";
import { body, display } from "@/lib/fonts";
import { shopifyKeys } from "@/lib/shopify-app/config";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "Visibloom", template: "%s · Visibloom" },
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const shopifyApiKey = shopifyKeys()?.apiKey;
  return (
    <html lang="en" className={`${display.variable} ${body.variable} antialiased`}>
      {/* The embedded Shopify app needs App Bridge to be the first script on the page, and not async. */}
      <head>
        {shopifyApiKey && <meta name="shopify-api-key" content={shopifyApiKey} />}
        {shopifyApiKey && (
          // Shopify requires this exact tag: synchronous, from its CDN, first on the page.
          // eslint-disable-next-line @next/next/no-sync-scripts
          <script src="https://cdn.shopify.com/shopifycloud/app-bridge.js" />
        )}
      </head>
      <body className="min-h-dvh bg-cream text-ink font-body">
        {children}
        <BookCallModal />
      </body>
    </html>
  );
}
