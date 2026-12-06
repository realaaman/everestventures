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
