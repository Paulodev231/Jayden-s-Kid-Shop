import Link from "next/link";
import { BrandLockup } from "@/components/BrandLockup";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import { CartButton } from "./CartButton";

/** Floating frosted-glass bar. Page links live here on desktop, in the bottom bar on phones. */
export function SiteHeader({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const other = locale === "fr" ? "en" : "fr";
  const links = [
    { href: `/${locale}/shop`, label: dict.nav.shop },
    { href: `/${locale}/size-guide`, label: dict.nav.sizeGuide },
    { href: `/${locale}/contact`, label: dict.nav.contact },
  ];
  return (
    <header className="sticky top-0 z-40 px-2.5 pt-2.5 sm:px-4 sm:pt-3">
      <div className="glass mx-auto flex h-[64px] max-w-6xl items-center gap-2 rounded-full pr-2 pl-3 sm:h-[72px] sm:gap-3 sm:pl-5">
        <Link href={`/${locale}`} aria-label={dict.header.home} className="mr-auto rounded-full no-underline">
          <BrandLockup preload />
        </Link>
        <nav aria-label={dict.header.mainNav} className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-full px-4 py-2.5 text-[15px] font-bold text-ink no-underline transition-colors hover:bg-white/80"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <LanguageSwitch
          to={other}
          label={dict.header.switchLanguage}
          shortLabel={other.toUpperCase()}
          ariaLabel={dict.header.switchLanguageLabel}
        />
        <CartButton href={`/${locale}/cart`} label={dict.header.cart} labelWithCount={dict.header.cartWithCount} />
      </div>
    </header>
  );
}
