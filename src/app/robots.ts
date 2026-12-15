import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/config/site-url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Private app and account pages: nothing there to index.
      disallow: ["/dashboard", "/library", "/import", "/sets", "/account", "/auth", "/reset-password", "/forgot-password"],
    },
    sitemap: `${getSiteUrl()}/sitemap.xml`,
  };
}
