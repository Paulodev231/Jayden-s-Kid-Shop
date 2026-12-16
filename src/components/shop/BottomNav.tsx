"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ComponentType, type SVGProps } from "react";
import { GridIcon, HomeIcon, PhoneIcon, RulerIcon, WhatsAppIcon } from "@/components/icons";
import { whatsappHref } from "@/lib/phone";

type Item = { href: string; label: string; icon: ComponentType<SVGProps<SVGSVGElement>>; match: (path: string) => boolean };

type Props = {
  locale: string;
  labels: { home: string; shop: string; sizes: string; contact: string; whatsapp: string; nav: string };
  whatsapp: string | null;
  waMessage: string;
};

/**
 * Phones: an app-style tab bar in frosted glass. Thumbs reach it, and every
 * page of the shop is one tap away.
 */
export function BottomNav(props: Props) {
  return (
    <Suspense fallback={<Bar {...props} path="" />}>
      <PathAwareBar {...props} />
    </Suspense>
  );
}

function PathAwareBar(props: Props) {
  return <Bar {...props} path={usePathname()} />;
}

function Bar({ locale, labels, whatsapp, waMessage, path }: Props & { path: string }) {
  const base = `/${locale}`;
  const items: Item[] = [
    { href: base, label: labels.home, icon: HomeIcon, match: (p) => p === base },
    {
      href: `${base}/shop`,
      label: labels.shop,
      icon: GridIcon,
      match: (p) => p.startsWith(`${base}/shop`) || p.startsWith(`${base}/p/`),
    },
    { href: `${base}/size-guide`, label: labels.sizes, icon: RulerIcon, match: (p) => p.startsWith(`${base}/size-guide`) },
    { href: `${base}/contact`, label: labels.contact, icon: PhoneIcon, match: (p) => p.startsWith(`${base}/contact`) },
  ];
  return (
    <nav
      aria-label={labels.nav}
      className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(10px,env(safe-area-inset-bottom))] md:hidden"
    >
      <ul className={`glass mx-auto grid max-w-md gap-1 rounded-[26px] p-1.5 ${whatsapp ? "grid-cols-5" : "grid-cols-4"}`}>
        {items.map(({ href, label, icon: Icon, match }) => {
          const active = match(path);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-[20px] text-[11.5px] font-extrabold no-underline transition-colors ${
                  active ? "bg-pink-50 text-pink-600" : "text-ink-muted"
                }`}
              >
                <span className="grid size-8 place-items-center">
                  <Icon className="size-[22px]" strokeWidth={active ? 2.3 : 1.9} />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
        {whatsapp ? (
          <li>
            <a
              href={whatsappHref(whatsapp, waMessage)}
              target="_blank"
              rel="noopener"
              className="flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-[20px] text-[11.5px] font-extrabold text-wa no-underline"
            >
              <span className="btn-wa grid size-8 place-items-center rounded-full">
                <WhatsAppIcon className="size-[18px]" />
              </span>
              {labels.whatsapp}
            </a>
          </li>
        ) : null}
      </ul>
    </nav>
  );
}
