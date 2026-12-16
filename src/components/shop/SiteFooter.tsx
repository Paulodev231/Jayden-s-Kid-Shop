import Link from "next/link";
import { BrandLockup } from "@/components/BrandLockup";
import { MapPinIcon, PhoneIcon } from "@/components/icons";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import { formatCameroonPhone, telHref } from "@/lib/phone";
import { getShopSettings } from "@/lib/shop";
import { WhatsAppButton } from "./WhatsAppButton";

export async function SiteFooter({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const settings = await getShopSettings();
  return (
    <footer className="relative mt-20 overflow-hidden rounded-t-[40px] bg-night text-white">
      {/* Soft brand glow in the corners. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(30rem_20rem_at_0%_0%,rgb(224_31_110/0.28),transparent_70%),radial-gradient(30rem_20rem_at_100%_100%,rgb(0_156_216/0.25),transparent_70%)]"
      />
      <div className="relative mx-auto grid max-w-6xl gap-10 px-6 pt-12 pb-8 md:grid-cols-[1.4fr_1fr_1.2fr]">
        <div className="flex flex-col gap-4">
          <span className="w-fit rounded-full bg-white/[0.06] py-2 pr-4 pl-2 ring-1 ring-white/10">
            <BrandLockup tone="dark" />
          </span>
          <p className="max-w-xs text-[15px] leading-relaxed text-night-muted">
            {dict.footer.tagline}
            <br />
            {dict.home.alwaysOpen}
          </p>
          <WhatsAppButton
            number={settings.whatsapp}
            message={dict.common.waHello}
            label={dict.common.whatsappCta}
            className="w-fit"
          />
        </div>
        <ul className="flex flex-col gap-1">
          {[
            { href: `/${locale}`, label: dict.nav.home },
            { href: `/${locale}/shop`, label: dict.nav.shop },
            { href: `/${locale}/size-guide`, label: dict.nav.sizeGuide },
            { href: `/${locale}/contact`, label: dict.nav.contact },
          ].map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="inline-flex min-h-11 items-center font-bold text-white no-underline hover:text-pink-300">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-2">
          {settings.phones.map((p) => (
            <a key={p} href={telHref(p)} className="inline-flex min-h-11 items-center gap-3 font-bold text-white no-underline">
              <span className="grid size-9 place-items-center rounded-full bg-white/10">
                <PhoneIcon className="size-[18px] text-pink-300" />
              </span>
              <span className="tabular-nums">{formatCameroonPhone(p)}</span>
            </a>
          ))}
          {settings.address ? (
            <p className="flex items-center gap-3 pt-1 text-[15px] text-night-muted">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/10">
                <MapPinIcon className="size-[18px] text-blue-300" />
              </span>
              <span>
                {settings.address}
                {settings.city ? `, ${settings.city}` : ""}
              </span>
            </p>
          ) : null}
        </div>
      </div>
      <p className="relative mx-auto max-w-6xl border-t border-white/10 px-6 pt-5 pb-28 text-center text-sm text-night-muted md:pb-8">
        {dict.common.returnsNote}
      </p>
    </footer>
  );
}
