import type { MetadataRoute } from "next";
import { locales } from "@/i18n/config";
import { siteUrl } from "@/lib/env";
import { getCatalogue } from "@/lib/shop";

/** Shop pages in both languages, each pointing at its translation. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const { products } = await getCatalogue();
  const paths = ["", "/shop", "/size-guide", "/contact", ...products.map((p) => `/p/${p.slug}`)];
  return paths.flatMap((path) =>
    locales.map((lang) => ({
      url: `${base}/${lang}${path}`,
      alternates: { languages: Object.fromEntries(locales.map((l) => [l, `${base}/${l}${path}`])) },
    })),
  );
}
