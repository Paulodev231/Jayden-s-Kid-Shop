import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Order pages are private links; admin is the owner's.
      disallow: ["/admin", "/fr/order/", "/en/order/", "/fr/cart", "/en/cart", "/fr/checkout", "/en/checkout"],
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
