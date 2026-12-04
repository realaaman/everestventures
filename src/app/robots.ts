import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";

// AI assistants' crawlers are welcome on the public pages; the app itself stays out.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/dashboard", "/studio", "/auth", "/preview", "/api", "/unsubscribe"] }],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
