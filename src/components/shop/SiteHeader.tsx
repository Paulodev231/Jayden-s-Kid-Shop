import Link from "next/link";
import { BrandLockup } from "@/components/BrandLockup";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import { CartButton } from "./CartButton";

export function SiteHeader({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const other = locale === "fr" ? "en" : "fr";
  const links = [
    { href: `/${locale}/shop`, label: dict.nav.shop },
    { href: `/${locale}/size-guide`, label: dict.nav.sizeGuide },
    { href: `/${locale}/contact`, label: dict.nav.contact },
  ];
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:h-20 sm:px-6">
        <Link href={`/${locale}`} aria-label={dict.header.home} className="mr-auto rounded-xl no-underline">
          <BrandLockup preload />
        </Link>
        <nav aria-label={dict.header.mainNav} className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-full px-4 py-2.5 text-[15px] font-bold text-ink no-underline transition-colors hover:bg-pink-50"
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
        <CartButton
          href={`/${locale}/cart`}
          label={dict.header.cart}
          labelWithCount={dict.header.cartWithCount}
        />
      </div>
      {/* Phone: the three links as a scrollable row under the logo. */}
      <nav aria-label={dict.header.mainNav} className="border-t border-line/70 md:hidden">
        <ul className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-2 [scrollbar-width:none]">
          {links.map((l) => (
            <li key={l.href} className="shrink-0">
              <Link href={l.href} className="block px-3 py-2.5 text-sm font-bold text-ink no-underline">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
