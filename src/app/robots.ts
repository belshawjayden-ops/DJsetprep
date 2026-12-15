import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/config/site-url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // The workspace runs in each visitor's browser; nothing there to index.
      disallow: ["/dashboard", "/library", "/import", "/sets", "/login", "/signup"],
    },
    sitemap: `${getSiteUrl()}/sitemap.xml`,
  };
}
