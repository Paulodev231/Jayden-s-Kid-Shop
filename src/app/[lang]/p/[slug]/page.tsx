import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ChevronLeftIcon } from "@/components/icons";
import { SectionHeading } from "@/components/shop/Heading";
import { ProductCard, cardLabels, toCard } from "@/components/shop/ProductCard";
import { WhatsAppButton } from "@/components/shop/WhatsAppButton";
import { HowToMeasure, SizeTable } from "@/components/shop/SizeTable";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { productImageUrl, tx } from "@/lib/catalogue";
import { formatFCFA } from "@/lib/money";
import { fill } from "@/i18n/format";
import { siteUrl } from "@/lib/env";
import { getCatalogue, getShopSettings, loadCatalogue } from "@/lib/shop";
import { AddToCart } from "./AddToCart";
import { Gallery } from "./Gallery";

export async function generateStaticParams() {
  const { products } = await getCatalogue();
  // Cache Components needs at least one entry; unknown slugs render on demand.
  return products.length ? products.map((p) => ({ slug: p.slug })) : [{ slug: "__none__" }];
}

async function findProduct(slug: string) {
  const cached = await getCatalogue();
  const product = cached.products.find((p) => p.slug === slug);
  if (product) return { catalogue: cached, product };
  // Not in the cached copy: it may be brand new. Check the database at
  // request time before answering "not found".
  await connection();
  const fresh = await loadCatalogue();
  return { catalogue: fresh, product: fresh.products.find((p) => p.slug === slug) ?? null };
}

export async function generateMetadata({ params }: PageProps<"/[lang]/p/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const locale = await getLocale();
  const { product } = await findProduct(slug);
  if (!product) return {};
  const name = tx(product.name, locale);
  const description = tx(product.description, locale) || `${name} · ${formatFCFA(product.price)}`;
  return {
    title: name,
    description: description.slice(0, 160),
    alternates: { languages: { fr: `/fr/p/${slug}`, en: `/en/p/${slug}` } },
    openGraph: {
      title: `${name} · ${formatFCFA(product.price)}`,
      description: description.slice(0, 160),
      images: product.images[0] ? [{ url: productImageUrl(product.images[0].path) }] : undefined,
    },
  };
}

export default function ProductPage({ params }: PageProps<"/[lang]/p/[slug]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductView params={params} />
    </Suspense>
  );
}

async function ProductView({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const locale = await getLocale();
  const [dict, { catalogue, product }, settings] = await Promise.all([getDictionary(locale), findProduct(slug), getShopSettings()]);
  if (!product) notFound();

  const t = dict.product;
  const name = tx(product.name, locale);
  const group = catalogue.sizeGroups.find((g) => g.id === product.sizeGroupId);
  const details = [
    { title: t.description, text: tx(product.description, locale) },
    { title: t.fabric, text: tx(product.fabric, locale) },
    { title: t.care, text: tx(product.care, locale) },
  ].filter((d) => d.text);
  const related = catalogue.products
    .filter((p) => p.id !== product.id && p.inStock && (!product.categoryId || p.categoryId === product.categoryId))
    .slice(0, 4);
  const labels = cardLabels(dict);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-14 px-4 pt-3 sm:px-6 sm:pt-6">
      <div className="flex flex-col gap-3">
        <Link
          href={`/${locale}/shop`}
          className="-ml-2 inline-flex min-h-11 w-fit items-center gap-1 rounded-full px-2 font-bold text-blue-600 no-underline"
        >
          <ChevronLeftIcon className="size-5" />
          {t.backToShop}
        </Link>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,560px)_1fr] lg:gap-12">
          <Gallery images={product.images} name={name} photoOf={t.photoOf} noPhoto={t.noPhoto} />
          <div className="flex flex-col gap-6 lg:card lg:sticky lg:top-28 lg:self-start lg:rounded-[32px] lg:p-8">
            <div className="flex flex-col gap-2">
              {product.badge ? (
                <span
                  className={`eyebrow w-fit rounded-full px-3 py-1.5 ${product.badge === "new" ? "bg-pink-50 text-pink-600" : "bg-blue-50 text-blue-700"}`}
                >
                  {product.badge === "new" ? dict.common.badgeNew : dict.common.badgeBestseller}
                </span>
              ) : null}
              <h1 className="font-display text-[2.1rem] leading-[1.08] font-semibold tracking-[-0.02em] sm:text-[2.6rem]">{name}</h1>
              <p className="text-[1.6rem] font-extrabold tabular-nums">{formatFCFA(product.price)}</p>
            </div>

            <AddToCart
              locale={locale}
              product={{ id: product.id, slug: product.slug, name: product.name, price: product.price, image: product.images[0]?.path ?? null }}
              sizes={product.sizes.map((s) => ({ variantId: s.variantId, label: s.label, stock: s.stock }))}
              colors={product.colors}
              t={t}
              common={dict.common}
              guideTitle={dict.sizeGuide.title}
              guide={
                <div className="flex flex-col gap-5">
                  <p className="text-[15px] text-ink-muted">{dict.sizeGuide.intro}</p>
                  {group ? <SizeTable group={group} locale={locale} t={dict.sizeGuide} /> : null}
                  <HowToMeasure t={dict.sizeGuide} />
                  <Link href={`/${locale}/size-guide`} className="font-extrabold">
                    {dict.nav.sizeGuide} →
                  </Link>
                </div>
              }
            />

            <WhatsAppButton
              number={settings.whatsapp}
              message={fill(t.waAbout, { name, url: `${siteUrl()}/${locale}/p/${product.slug}` })}
              label={t.askWhatsapp}
              variant="soft"
              className="w-full text-[15px]"
            />

            <p className="rounded-2xl bg-pink-50 px-4 py-3 text-[15px] font-bold text-pink-700">{dict.common.returnsNote}</p>

            {details.length ? (
              <div className="flex flex-col divide-y divide-line border-y border-line">
                {details.map((d) => (
                  <section key={d.title} className="py-4">
                    <h2 className="font-extrabold">{d.title}</h2>
                    <p className="mt-1 text-[15px] leading-relaxed whitespace-pre-line text-ink-muted">{d.text}</p>
                  </section>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {related.length ? (
        <section aria-labelledby="related-title" className="flex flex-col gap-6">
          <SectionHeading id="related-title" title={t.related} />
          <ul className="grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-4 sm:gap-x-5">
            {related.map((p) => (
              <li key={p.id}>
                <ProductCard product={toCard(p)} locale={locale} labels={labels} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function ProductSkeleton() {
  return (
    <div aria-hidden="true" className="mx-auto grid max-w-6xl animate-pulse gap-6 px-4 pt-16 sm:px-6 lg:grid-cols-[560px_1fr]">
      <div className="aspect-[4/5] rounded-[28px] bg-pink-50" />
      <div className="flex flex-col gap-3">
        <div className="h-9 w-3/4 rounded-xl bg-surface" />
        <div className="h-8 w-1/3 rounded-xl bg-surface" />
        <div className="mt-4 h-12 rounded-2xl bg-surface" />
        <div className="h-13 rounded-full bg-pink-50" />
      </div>
    </div>
  );
}
