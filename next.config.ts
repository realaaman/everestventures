import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Short comparison URLs (shown in our videos) go to the canonical pages.
  async redirects() {
    return [
      { source: "/compare/localfalcon", destination: "/compare/local-falcon", permanent: true },
      { source: "/compare/otterly", destination: "/compare/otterly-ai", permanent: true },
      { source: "/compare/peec", destination: "/compare/peec-ai", permanent: true },
      { source: "/vs/:slug", destination: "/compare/:slug", permanent: true },
      { source: "/signup", destination: "/login?signup=1", permanent: false },
    ];
  },
  // The embedded Shopify app loads inside the merchant's Shopify admin, so only that may frame it.
  async headers() {
    return [
      {
        source: "/shopify/:path*",
        headers: [{ key: "Content-Security-Policy", value: "frame-ancestors https://admin.shopify.com https://*.myshopify.com" }],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
