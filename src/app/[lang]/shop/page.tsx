import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHero } from "@/components/shop/Heading";
import { ProductCard, cardLabels, toCard } from "@/components/shop/ProductCard";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { tx } from "@/lib/catalogue";
import { ageSortKey } from "@/lib/sizes";
import { slugify } from "@/lib/slug";
import { AUDIENCES, getCatalogue } from "@/lib/shop";
import { ShopBrowser, type BrowserProduct } from "./ShopBrowser";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return { title: dict.shop.title };
}

export default async function ShopPage() {
  const locale = await getLocale();
  const [dict, catalogue] = await Promise.all([getDictionary(locale), getCatalogue()]);
  const labels = cardLabels(dict);

  const products: BrowserProduct[] = catalogue.products.map((p) => ({
    ...toCard(p),
    categoryId: p.categoryId,
    audience: p.audience,
    sizeSlugs: p.sizes.filter((s) => s.stock > 0).map((s) => slugify(tx(s.label, locale), "")),
  }));

  // One chip per size label, youngest first (each product has its own sizes).
  const seen = new Set<string>();
  const sizes: { slug: string; label: string; order: number }[] = [];
  for (const g of catalogue.sizeGroups) {
    for (const o of g.options) {
      const label = tx(o.label, locale);
      const slug = slugify(label, "");
      if (slug && !seen.has(slug)) {
        seen.add(slug);
        sizes.push({ slug, label, order: ageSortKey(o.label) });
      }
    }
  }
  sizes.sort((a, b) => a.order - b.order);
  const usedSizes = sizes.filter((s) => products.some((p) => p.sizeSlugs.includes(s.slug)));
  const categories = catalogue.categories
    .filter((c) => products.some((p) => p.categoryId === c.id))
    .map((c) => ({ id: c.id, slug: c.slug, name: tx(c.name, locale) }));

  const plainGrid = (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4">
      {products.map((p, i) => (
        <li key={p.id}>
          <ProductCard product={p} locale={locale} labels={labels} preload={i < 2} />
        </li>
      ))}
    </ul>
  );

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 sm:px-6">
      <PageHero eyebrow={dict.shop.eyebrow} title={dict.shop.title} intro={dict.shop.intro} />
      {products.length ? (
        // The filters read the address bar (?c=robes&size=4-ans), which only
        // exists in the browser: until then, show every product.
        <Suspense fallback={plainGrid}>
          <ShopBrowser
            locale={locale}
            products={products}
            categories={categories}
            audiences={AUDIENCES.filter((a) => products.some((p) => p.audience === a || p.audience === "both"))}
            sizes={usedSizes}
            labels={labels}
            t={dict.shop}
          />
        </Suspense>
      ) : (
        <p className="card rounded-[28px] px-6 py-12 text-center text-lg font-bold text-blue-700">{dict.shop.empty}</p>
      )}
    </div>
  );
}
