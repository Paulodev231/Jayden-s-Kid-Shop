import { LanguageSwitch } from "@/components/LanguageSwitch";
import { Wordmark } from "@/components/Wordmark";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { formatCameroonPhone, telHref } from "@/lib/phone";
import { SHOP_FACTS } from "@/lib/shop-facts";

/** Phase 1 holding page. Replaced by the storefront home in phase 4. */
export default async function HoldingPage() {
  const locale = await getLocale();
  const dict = await getDictionary(locale);
  const other = locale === "fr" ? "en" : "fr";

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col px-5">
      <header className="flex items-center justify-between py-4">
        <Wordmark />
        <LanguageSwitch
          to={other}
          label={dict.header.switchLanguage}
          ariaLabel={dict.header.switchLanguageLabel}
        />
      </header>

      <main className="flex flex-1 flex-col justify-center gap-8 py-10">
        <div className="space-y-3">
          <h1 className="text-3xl font-bold leading-tight">{dict.holding.heading}</h1>
          <p className="text-lg text-ink-muted">{dict.holding.body}</p>
        </div>

        <section className="space-y-5 rounded-card bg-surface p-5">
          <div>
            <h2 className="text-sm font-semibold text-ink-muted">{dict.holding.phones}</h2>
            <ul className="mt-2 flex flex-col gap-2">
              {SHOP_FACTS.phones.map((phone) => (
                <li key={phone}>
                  <a
                    href={telHref(phone)}
                    className="inline-flex min-h-11 items-center gap-3 rounded-full bg-pink px-5 font-semibold text-white"
                  >
                    {dict.holding.callUs} {formatCameroonPhone(phone)}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-sm font-semibold text-ink-muted">{dict.holding.address}</h2>
            <p className="mt-1 font-semibold">{SHOP_FACTS.address}</p>
          </div>
        </section>
      </main>

      <footer className="py-6 text-sm text-ink-muted">{SHOP_FACTS.name}</footer>
    </div>
  );
}
