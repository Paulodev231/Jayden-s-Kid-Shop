import Image from "next/image";
import { BrandLockup } from "@/components/BrandLockup";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { ArrowRightIcon, MapPinIcon, PhoneIcon } from "@/components/icons";
import mark from "@/assets/brand/mark.png";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { formatCameroonPhone, telHref } from "@/lib/phone";
import { SHOP_FACTS } from "@/lib/shop-facts";

/** Phase 1 holding page. Replaced by the storefront home in phase 4. */
export default async function HoldingPage() {
  const locale = await getLocale();
  const dict = await getDictionary(locale);
  const t = dict.holding;
  const other = locale === "fr" ? "en" : "fr";

  // Boy blue, girl pink: the two numbers take one colour each.
  const accents = [
    { circle: "bg-pink-500 shadow-pink", arrow: "text-pink-500" },
    { circle: "bg-blue-500", arrow: "text-blue-600" },
  ];

  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col px-4 sm:px-6">
      <header className="flex h-20 items-center justify-between">
        <a href={`/${locale}`} aria-label={dict.header.home} className="rounded-xl">
          <BrandLockup preload />
        </a>
        <LanguageSwitch
          to={other}
          label={dict.header.switchLanguage}
          ariaLabel={dict.header.switchLanguageLabel}
        />
      </header>

      <main className="flex flex-1 flex-col gap-6 pb-10">
        {/* Hero: soft pink panel, the logo's own illustration standing on its edge */}
        <section className="relative overflow-hidden rounded-[28px] bg-pink-50 lg:grid lg:grid-cols-[1.1fr_1fr] lg:items-end">
          <div className="px-6 pt-8 sm:px-10 sm:pt-12 lg:pb-16">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm font-bold text-pink-600">
              <MapPinIcon className="size-4" />
              {t.eyebrow}
            </p>
            <h1 className="mt-5 text-[2.6rem] leading-[1.04] font-extrabold tracking-tight text-balance text-ink sm:text-6xl">
              {t.headingBefore}
              <span className="text-pink-500">{t.headingAccent}</span>
            </h1>
            <p className="mt-4 max-w-md text-lg leading-relaxed text-ink-muted">{t.body}</p>
          </div>
          <Image
            src={mark}
            alt={t.illustrationAlt}
            preload
            placeholder="blur"
            sizes="(min-width: 1024px) 440px, 340px"
            className="mx-auto mt-6 w-[86%] max-w-[340px] lg:mt-12 lg:max-w-[440px] lg:w-full lg:pr-8"
          />
        </section>

        <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:items-start">
          <section aria-labelledby="call-title" className="rounded-[28px] border border-line p-5 sm:p-7">
            <h2 id="call-title" className="text-xl font-extrabold tracking-tight">
              {t.callTitle}
            </h2>
            <ul className="mt-4 grid gap-3">
              {SHOP_FACTS.phones.map((phone, i) => {
                const accent = accents[i % accents.length];
                return (
                  <li key={phone}>
                    <a
                      href={telHref(phone)}
                      className="group flex min-h-[76px] items-center gap-4 rounded-2xl bg-white p-3 pr-4 text-ink no-underline shadow-soft ring-1 ring-line transition-transform active:scale-[0.98]"
                    >
                      <span
                        className={`grid size-12 shrink-0 place-items-center rounded-full text-white ${accent.circle}`}
                      >
                        <PhoneIcon className="size-[22px]" />
                      </span>
                      <span className="flex flex-col">
                        <span className="text-sm font-semibold text-ink-muted">{t.callLabel}</span>
                        <span className="text-[1.4rem] leading-tight font-extrabold tracking-wide tabular-nums">
                          {formatCameroonPhone(phone)}
                        </span>
                      </span>
                      <ArrowRightIcon
                        className={`ml-auto size-5 transition-transform group-hover:translate-x-0.5 ${accent.arrow}`}
                      />
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>

          <section
            aria-labelledby="address-title"
            className="flex items-start gap-4 rounded-[28px] bg-blue-50 p-5 sm:p-7"
          >
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-white text-blue-600">
              <MapPinIcon className="size-[22px]" />
            </span>
            <div>
              <h2 id="address-title" className="text-sm font-semibold text-ink-muted">
                {t.addressTitle}
              </h2>
              <p className="mt-0.5 text-xl font-extrabold tracking-tight">{SHOP_FACTS.address}</p>
              <p className="text-lg text-ink-muted">{SHOP_FACTS.city}</p>
            </div>
          </section>
        </div>
      </main>

      <footer className="flex flex-col items-start gap-3 border-t border-line py-6 sm:flex-row sm:items-center sm:justify-between">
        <BrandLockup />
        <p className="text-sm text-ink-muted">{dict.footer.tagline}</p>
      </footer>
    </div>
  );
}
