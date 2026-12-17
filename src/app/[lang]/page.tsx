import Image from "next/image";
import Link from "next/link";
import mark from "@/assets/brand/mark.png";
import { ArrowRightIcon, CheckIcon, MapPinIcon, PhoneIcon, RulerIcon, WhatsAppIcon } from "@/components/icons";
import { SectionHeading } from "@/components/shop/Heading";
import { ProductCard, cardLabels, toCard } from "@/components/shop/ProductCard";
import { WhatsAppButton } from "@/components/shop/WhatsAppButton";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { productImageUrl, tx } from "@/lib/catalogue";
import { formatCameroonPhone, telHref } from "@/lib/phone";
import { AUDIENCES, getCatalogue, getShopSettings } from "@/lib/shop";

export default async function HomePage() {
  const locale = await getLocale();
  const [dict, catalogue, settings] = await Promise.all([getDictionary(locale), getCatalogue(), getShopSettings()]);
  const t = dict.home;
  const labels = cardLabels(dict);
  const latest = [...catalogue.products].sort((a, b) => Number(b.inStock) - Number(a.inStock)).slice(0, 8);

  const forTiles = AUDIENCES.map((a) => {
    const matches = catalogue.products.filter((p) => p.audience === a || p.audience === "both");
    return { id: a, count: matches.length, cover: matches.find((p) => p.images[0])?.images[0]?.path };
  }).filter((a) => a.count > 0);

  const tiles = catalogue.categories
    .map((c) => ({ ...c, cover: catalogue.products.find((p) => p.categoryId === c.id && p.images[0])?.images[0]?.path }))
    .filter((c) => catalogue.products.some((p) => p.categoryId === c.id));

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-14 px-4 pt-4 sm:gap-20 sm:px-6 sm:pt-6">
      {/* Hero */}
      <section className="relative isolate overflow-hidden rounded-[36px] bg-[radial-gradient(38rem_26rem_at_85%_25%,rgb(0_156_216/0.18),transparent_65%),radial-gradient(34rem_24rem_at_10%_100%,rgb(247_205_74/0.22),transparent_60%),linear-gradient(160deg,#fff4f8_0%,#ffe7f0_55%,#fdf1f7_100%)] shadow-[0_0_0_1px_rgb(255_255_255/0.8)_inset,0_30px_60px_-40px_rgb(224_31_110/0.45)] lg:grid lg:grid-cols-[1.2fr_1fr] lg:items-center">
        <span aria-hidden="true" className="absolute top-10 right-12 size-3 animate-float rounded-full bg-sun" />
        <span aria-hidden="true" className="absolute top-28 right-32 size-2 animate-float rounded-full bg-leaf [animation-delay:1.5s]" />
        <span aria-hidden="true" className="absolute top-1/2 left-[46%] hidden size-2.5 animate-float rounded-full bg-blue-500 [animation-delay:3s] lg:block" />
        <div className="relative animate-rise px-6 pt-8 sm:px-12 sm:pt-14 lg:pb-16">
          {settings.address ? (
            <p className="glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-bold text-pink-600">
              <MapPinIcon className="size-4" />
              {[settings.address, settings.city].filter(Boolean).join(" · ")}
            </p>
          ) : null}
          <h1 className="mt-6 font-display text-[2.7rem] leading-[1.02] font-semibold tracking-[-0.025em] sm:text-[4.4rem]">
            {t.headingBefore}
            <em className="text-pink-500 italic">{t.headingAccent}</em>
          </h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-ink-muted">{t.body}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href={`/${locale}/shop`}
              className="btn-primary inline-flex min-h-14 items-center gap-2 rounded-full px-8 text-[17px] font-extrabold no-underline transition-transform active:scale-[0.98]"
            >
              {t.shopCta}
              <ArrowRightIcon className="size-5" />
            </Link>
            <Link
              href={`/${locale}/size-guide`}
              className="glass inline-flex min-h-14 items-center gap-2 rounded-full px-6 text-[17px] font-extrabold text-ink no-underline"
            >
              <RulerIcon className="size-5 text-blue-600" />
              {t.sizeGuideCta}
            </Link>
          </div>
          <ul className="mt-7 flex flex-wrap gap-2">
            {t.chips.map((chip) => (
              <li key={chip} className="inline-flex items-center gap-1.5 rounded-full bg-white/60 px-3 py-1.5 text-[13px] font-bold text-ink ring-1 ring-white">
                <CheckIcon className="size-3.5 text-pink-600" strokeWidth={3} />
                {chip}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative mt-6 flex justify-center pb-2 lg:mt-0 lg:pr-10">
          <span aria-hidden="true" className="absolute top-1/2 left-1/2 size-[78%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/70 blur-2xl" />
          <Image
            src={mark}
            alt={t.illustrationAlt}
            preload
            placeholder="blur"
            sizes="(min-width: 1024px) 440px, 320px"
            className="relative w-[78%] max-w-[320px] drop-shadow-[0_24px_30px_rgb(224_31_110/0.22)] lg:w-full lg:max-w-[440px]"
          />
        </div>
      </section>

      {/* Girls / boys */}
      {forTiles.length ? (
        <section aria-labelledby="for-title" className="flex flex-col gap-6">
          <SectionHeading id="for-title" eyebrow={t.audienceEyebrow} title={t.audienceTitle} />
          <ul className="grid grid-cols-2 gap-3 sm:gap-5">
            {forTiles.map((a) => (
              <li key={a.id}>
                <Link
                  href={`/${locale}/shop?for=${a.id}`}
                  className={`group relative block aspect-[4/5] overflow-hidden rounded-[30px] no-underline sm:aspect-[16/10] ${
                    a.id === "girls"
                      ? "bg-gradient-to-br from-pink-100 via-pink-50 to-white shadow-[0_24px_40px_-24px_rgb(224_31_110/0.55)]"
                      : "bg-gradient-to-br from-blue-100 via-blue-50 to-white shadow-[0_24px_40px_-24px_rgb(0_120_190/0.55)]"
                  }`}
                >
                  {a.cover ? (
                    <Image
                      src={productImageUrl(a.cover)}
                      alt=""
                      fill
                      sizes="(min-width: 640px) 50vw, 50vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-[1.05]"
                    />
                  ) : null}
                  <span className="glass absolute inset-x-2.5 bottom-2.5 flex flex-col gap-0.5 rounded-[20px] px-4 py-3">
                    <span className={`font-display text-2xl font-semibold ${a.id === "girls" ? "text-pink-600" : "text-blue-600"}`}>
                      {a.id === "girls" ? t.girls : t.boys}
                    </span>
                    <span className="flex items-center gap-1.5 text-sm font-bold text-ink">
                      {t.audienceCta}
                      <ArrowRightIcon className="size-3.5 shrink-0 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Categories */}
      {tiles.length > 1 ? (
        <section aria-labelledby="cat-title" className="flex flex-col gap-6">
          <SectionHeading id="cat-title" eyebrow={t.categoriesEyebrow} title={t.categoriesTitle} />
          <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-0 lg:grid-cols-4">
            {tiles.map((c) => (
              <li key={c.id} className="w-[44%] shrink-0 snap-start sm:w-auto">
                <Link
                  href={`/${locale}/shop?c=${c.slug}`}
                  className="group relative block aspect-[4/5] overflow-hidden rounded-[26px] bg-gradient-to-b from-pink-50 to-blue-50 no-underline shadow-[0_14px_30px_-18px_rgb(27_32_48/0.35)]"
                >
                  {c.cover ? (
                    <Image
                      src={productImageUrl(c.cover)}
                      alt=""
                      fill
                      sizes="(min-width: 640px) 25vw, 44vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-[1.05]"
                    />
                  ) : null}
                  <span className="glass absolute inset-x-2.5 bottom-2.5 flex items-center justify-between gap-2 rounded-[18px] px-4 py-3 text-[16px] font-extrabold text-ink">
                    {tx(c.name, locale)}
                    <ArrowRightIcon className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* New in */}
      <section aria-labelledby="new-title" className="flex flex-col gap-6">
        <SectionHeading
          id="new-title"
          eyebrow={t.newEyebrow}
          title={t.newTitle}
          action={
            latest.length ? (
              <Link
                href={`/${locale}/shop`}
                className="glass inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full px-4 font-extrabold text-blue-600 no-underline"
              >
                {t.seeAll}
                <ArrowRightIcon className="size-4" />
              </Link>
            ) : null
          }
        />
        {latest.length ? (
          <ul className="grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4">
            {latest.map((p, i) => (
              <li key={p.id}>
                <ProductCard product={toCard(p)} locale={locale} labels={labels} preload={i < 2} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="card rounded-[28px] px-6 py-12 text-center text-lg font-bold text-blue-700">{t.emptyShop}</p>
        )}
      </section>

      {/* How to order: a dark band for rhythm */}
      <section
        aria-labelledby="how-title"
        className="relative isolate overflow-hidden rounded-[36px] bg-night px-5 py-10 text-white sm:px-10 sm:py-14"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(28rem_18rem_at_100%_0%,rgb(0_156_216/0.32),transparent_70%),radial-gradient(28rem_18rem_at_0%_100%,rgb(224_31_110/0.3),transparent_70%)]"
        />
        <p className="eyebrow text-blue-300">{t.howEyebrow}</p>
        <h2 id="how-title" className="mt-2 font-display text-[1.9rem] leading-tight font-semibold tracking-[-0.015em] sm:text-[2.4rem]">
          {t.howTitle}
        </h2>
        <ol className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {t.steps.map((step, i) => (
            <li
              key={step.title}
              className="flex gap-4 rounded-[24px] bg-white/[0.06] p-5 ring-1 ring-white/10 lg:flex-col"
            >
              <span
                aria-hidden="true"
                className={`grid size-11 shrink-0 place-items-center rounded-full font-display text-xl font-semibold text-white ${
                  i % 2 ? "bg-gradient-to-b from-blue-500 to-blue-600" : "bg-gradient-to-b from-pink-500 to-pink-600"
                }`}
              >
                {i + 1}
              </span>
              <span>
                <span className="block text-lg font-extrabold">{step.title}</span>
                <span className="mt-1 block text-[15px] leading-relaxed text-night-muted">{step.text}</span>
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-6 rounded-2xl bg-pink-500/15 px-5 py-4 text-[15px] font-bold text-pink-200 ring-1 ring-pink-300/25">
          {dict.common.returnsNote}
        </p>
      </section>

      {/* Contact */}
      {settings.phones.length || settings.address || settings.whatsapp ? (
        <section aria-labelledby="contact-title" className="flex flex-col gap-6">
          <SectionHeading id="contact-title" eyebrow={t.contactEyebrow} title={t.callTitle} />
          <div className="grid gap-4 lg:grid-cols-3">
            {settings.whatsapp ? (
              <div className="flex flex-col justify-between gap-5 rounded-[28px] bg-gradient-to-br from-wa-50 to-white p-6 shadow-[0_0_0_1px_rgb(11_122_67/0.12)] lg:row-span-2">
                <span className="btn-wa grid size-12 place-items-center rounded-full">
                  <WhatsAppIcon className="size-6" />
                </span>
                <div>
                  <p className="font-display text-2xl leading-tight font-semibold">{t.waTitle}</p>
                  <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">{t.waText}</p>
                </div>
                <WhatsAppButton number={settings.whatsapp} message={dict.common.waHello} label={dict.common.whatsappCta} />
              </div>
            ) : null}
            {settings.phones.map((phone, i) => (
              <a
                key={phone}
                href={telHref(phone)}
                className="card group flex min-h-[88px] items-center gap-4 rounded-[24px] p-4 pr-5 text-ink no-underline transition-transform active:scale-[0.98]"
              >
                <span
                  className={`grid size-12 shrink-0 place-items-center rounded-full text-white ${
                    i % 2 ? "bg-gradient-to-b from-blue-500 to-blue-600 shadow-blue" : "btn-primary"
                  }`}
                >
                  <PhoneIcon className="size-[22px]" />
                </span>
                <span className="flex flex-col">
                  <span className="text-sm font-semibold text-ink-muted">{dict.common.callLabel}</span>
                  <span className="text-[1.4rem] leading-tight font-extrabold tracking-wide tabular-nums">
                    {formatCameroonPhone(phone)}
                  </span>
                </span>
                <ArrowRightIcon className={`ml-auto size-5 transition-transform group-hover:translate-x-0.5 ${i % 2 ? "text-blue-600" : "text-pink-500"}`} />
              </a>
            ))}
            {settings.address ? (
              <div className="glass flex items-start gap-4 rounded-[24px] p-5 lg:col-span-2">
                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-blue-50 text-blue-600">
                  <MapPinIcon className="size-[22px]" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-ink-muted">{t.addressTitle}</h3>
                  <p className="mt-0.5 text-xl font-extrabold tracking-tight">
                    {settings.address}
                    {settings.city ? <span className="font-semibold text-ink-muted">, {settings.city}</span> : null}
                  </p>
                  <p className="mt-2 text-[15px] font-bold text-blue-700">{t.alwaysOpen}</p>
                </div>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}
    </div>
  );
}
