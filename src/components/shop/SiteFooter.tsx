import Link from "next/link";
import { BrandLockup } from "@/components/BrandLockup";
import { MapPinIcon, PhoneIcon } from "@/components/icons";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import { formatCameroonPhone, telHref } from "@/lib/phone";
import { getShopSettings } from "@/lib/shop";

export async function SiteFooter({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const settings = await getShopSettings();
  return (
    <footer className="mt-16 bg-surface">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.3fr_1fr_1fr]">
        <div className="flex flex-col gap-3">
          <BrandLockup />
          <p className="text-[15px] text-ink-muted">{dict.footer.tagline}</p>
          <p className="text-[15px] text-ink-muted">{dict.home.alwaysOpen}</p>
        </div>
        <ul className="flex flex-col gap-1">
          {[
            { href: `/${locale}/shop`, label: dict.nav.shop },
            { href: `/${locale}/size-guide`, label: dict.nav.sizeGuide },
            { href: `/${locale}/contact`, label: dict.nav.contact },
          ].map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="inline-flex min-h-11 items-center font-bold text-ink no-underline hover:text-pink-600">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-2">
          {settings.phones.map((p) => (
            <a key={p} href={telHref(p)} className="inline-flex min-h-11 items-center gap-2 font-bold text-ink no-underline">
              <PhoneIcon className="size-[18px] text-pink-500" />
              <span className="tabular-nums">{formatCameroonPhone(p)}</span>
            </a>
          ))}
          {settings.address ? (
            <p className="flex items-start gap-2 pt-1 text-[15px] text-ink-muted">
              <MapPinIcon className="mt-0.5 size-[18px] shrink-0 text-blue-600" />
              <span>
                {settings.address}
                {settings.city ? `, ${settings.city}` : ""}
              </span>
            </p>
          ) : null}
        </div>
      </div>
      <p className="border-t border-line px-4 py-5 text-center text-sm text-ink-muted">{dict.common.returnsNote}</p>
    </footer>
  );
}
