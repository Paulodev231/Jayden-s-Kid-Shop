import Image from "next/image";
import Link from "next/link";
import mark from "@/assets/brand/mark.png";
import { ArrowRightIcon, MapPinIcon, PhoneIcon, RulerIcon } from "@/components/icons";
import { ProductCard, cardLabels, toCard } from "@/components/shop/ProductCard";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { productImageUrl, tx } from "@/lib/catalogue";
import { formatCameroonPhone, telHref } from "@/lib/phone";
import { getCatalogue, getShopSettings } from "@/lib/shop";

export default async function HomePage() {
  const locale = await getLocale();
  const [dict, catalogue, settings] = await Promise.all([getDictionary(locale), getCatalogue(), getShopSettings()]);
  const t = dict.home;
  const labels = cardLabels(dict);
  const latest = [...catalogue.products].sort((a, b) => Number(b.inStock) - Number(a.inStock)).slice(0, 8);

  const tiles = catalogue.categories
    .map((c) => ({ ...c, cover: catalogue.products.find((p) => p.categoryId === c.id && p.images[0])?.images[0]?.path }))
    .filter((c) => catalogue.products.some((p) => p.categoryId === c.id));

  // Boy blue, girl pink, alternating.
  const tones = ["bg-pink-50 text-pink-600", "bg-blue-50 text-blue-600"];
  const stepTones = ["bg-pink-500", "bg-blue-500", "bg-pink-500", "bg-blue-500"];

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-14 px-4 pt-4 sm:px-6 sm:pt-6">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-[32px] bg-pink-50 lg:grid lg:grid-cols-[1.15fr_1fr] lg:items-end">
        <span aria-hidden="true" className="absolute top-8 right-10 size-3 rounded-full bg-sun" />
        <span aria-hidden="true" className="absolute top-24 right-28 size-2 rounded-full bg-leaf" />
        <span aria-hidden="true" className="absolute -bottom-16 -left-16 size-56 rounded-full bg-white/50" />
        <div className="relative px-6 pt-8 sm:px-10 sm:pt-12 lg:pb-16">
          {settings.address ? (
            <p className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm font-bold text-pink-600">
              <MapPinIcon className="size-4" />
              {[settings.address, settings.city].filter(Boolean).join(" · ")}
            </p>
          ) : null}
          <h1 className="mt-5 text-[2.5rem] leading-[1.04] font-extrabold tracking-tight text-balance sm:text-6xl">
            {t.headingBefore}
            <span className="text-pink-500">{t.headingAccent}</span>
          </h1>
          <p className="mt-4 max-w-md text-lg leading-relaxed text-ink-muted">{t.body}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href={`/${locale}/shop`}
              className="inline-flex min-h-13 items-center gap-2 rounded-full bg-pink-500 px-7 text-[17px] font-extrabold text-white no-underline shadow-pink transition-transform active:scale-[0.98]"
            >
              {t.shopCta}
              <ArrowRightIcon className="size-5" />
            </Link>
            <Link
              href={`/${locale}/size-guide`}
              className="inline-flex min-h-13 items-center gap-2 rounded-full bg-white px-6 text-[17px] font-extrabold text-ink no-underline ring-1 ring-line"
            >
              <RulerIcon className="size-5 text-blue-600" />
              {t.sizeGuideCta}
            </Link>
          </div>
        </div>
        <Image
          src={mark}
          alt={t.illustrationAlt}
          preload
          placeholder="blur"
          sizes="(min-width: 1024px) 440px, 320px"
          className="relative mx-auto mt-8 w-[80%] max-w-[320px] lg:mt-12 lg:w-full lg:max-w-[440px] lg:pr-8"
        />
      </section>

      {/* Categories */}
      {tiles.length > 1 ? (
        <section aria-labelledby="cat-title" className="flex flex-col gap-4">
          <h2 id="cat-title" className="text-2xl font-extrabold tracking-tight">
            {t.categoriesTitle}
          </h2>
          <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-4">
            {tiles.map((c, i) => (
              <li key={c.id} className="w-40 shrink-0 snap-start sm:w-auto">
                <Link
                  href={`/${locale}/shop?c=${c.slug}`}
                  className={`flex h-full flex-col overflow-hidden rounded-[24px] no-underline ${tones[i % 2]}`}
                >
                  <span className="relative aspect-square">
                    {c.cover ? (
                      <Image src={productImageUrl(c.cover)} alt="" fill sizes="(min-width: 640px) 25vw, 160px" className="object-cover" />
                    ) : null}
                  </span>
                  <span className="flex items-center justify-between gap-2 px-4 py-3 text-[17px] font-extrabold">
                    {tx(c.name, locale)}
                    <ArrowRightIcon className="size-4 shrink-0" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* New in */}
      <section aria-labelledby="new-title" className="flex flex-col gap-4">
        <div className="flex items-end justify-between gap-4">
          <h2 id="new-title" className="text-2xl font-extrabold tracking-tight">
            {t.newTitle}
          </h2>
          {latest.length ? (
            <Link href={`/${locale}/shop`} className="inline-flex min-h-11 items-center gap-1 font-extrabold text-blue-600 no-underline">
              {t.seeAll}
              <ArrowRightIcon className="size-4" />
            </Link>
          ) : null}
        </div>
        {latest.length ? (
          <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4">
            {latest.map((p, i) => (
              <li key={p.id}>
                <ProductCard product={toCard(p)} locale={locale} labels={labels} preload={i < 2} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-[24px] bg-blue-50 px-6 py-10 text-center text-lg font-bold text-blue-700">{t.emptyShop}</p>
        )}
      </section>

      {/* How to order */}
      <section aria-labelledby="how-title" className="flex flex-col gap-4">
        <h2 id="how-title" className="text-2xl font-extrabold tracking-tight">
          {t.howTitle}
        </h2>
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {t.steps.map((step, i) => (
            <li key={step.title} className="flex gap-4 rounded-[24px] bg-surface p-5 lg:flex-col">
              <span
                aria-hidden="true"
                className={`grid size-11 shrink-0 place-items-center rounded-full text-lg font-extrabold text-white ${stepTones[i % 4]}`}
              >
                {i + 1}
              </span>
              <span>
                <span className="block text-lg font-extrabold">{step.title}</span>
                <span className="mt-1 block text-[15px] leading-relaxed text-ink-muted">{step.text}</span>
              </span>
            </li>
          ))}
        </ol>
        <p className="rounded-2xl bg-pink-50 px-5 py-4 text-[15px] font-bold text-pink-700">{dict.common.returnsNote}</p>
      </section>

      {/* Contact */}
      {settings.phones.length || settings.address ? (
        <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr] lg:items-start">
          {settings.phones.length ? (
            <section aria-labelledby="call-title" className="rounded-[28px] border border-line p-5 sm:p-7">
              <h2 id="call-title" className="text-xl font-extrabold tracking-tight">
                {t.callTitle}
              </h2>
              <ul className="mt-4 grid gap-3">
                {settings.phones.map((phone, i) => (
                  <li key={phone}>
                    <a
                      href={telHref(phone)}
                      className="group flex min-h-[76px] items-center gap-4 rounded-2xl bg-white p-3 pr-4 text-ink no-underline shadow-soft ring-1 ring-line transition-transform active:scale-[0.98]"
                    >
                      <span
                        className={`grid size-12 shrink-0 place-items-center rounded-full text-white ${i % 2 ? "bg-blue-500" : "bg-pink-500 shadow-pink"}`}
                      >
                        <PhoneIcon className="size-[22px]" />
                      </span>
                      <span className="flex flex-col">
                        <span className="text-sm font-semibold text-ink-muted">{dict.common.callLabel}</span>
                        <span className="text-[1.4rem] leading-tight font-extrabold tracking-wide tabular-nums">
                          {formatCameroonPhone(phone)}
                        </span>
                      </span>
                      <ArrowRightIcon className={`ml-auto size-5 ${i % 2 ? "text-blue-600" : "text-pink-500"}`} />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {settings.address ? (
            <section aria-labelledby="address-title" className="flex items-start gap-4 rounded-[28px] bg-blue-50 p-5 sm:p-7">
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-white text-blue-600">
                <MapPinIcon className="size-[22px]" />
              </span>
              <div>
                <h2 id="address-title" className="text-sm font-semibold text-ink-muted">
                  {t.addressTitle}
                </h2>
                <p className="mt-0.5 text-xl font-extrabold tracking-tight">{settings.address}</p>
                {settings.city ? <p className="text-lg text-ink-muted">{settings.city}</p> : null}
                <p className="mt-3 text-[15px] font-bold text-blue-700">{t.alwaysOpen}</p>
              </div>
            </section>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
