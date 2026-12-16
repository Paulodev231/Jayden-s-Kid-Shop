"use client";

import { usePathname, useRouter } from "next/navigation";
import { Suspense, type MouseEvent } from "react";
import { GlobeIcon } from "@/components/icons";
import { LOCALE_COOKIE, type Locale, switchLocalePath } from "@/i18n/config";

/**
 * Switches language on the current page, keeping the path and query string
 * (so a filtered shop page stays filtered), and remembers the choice for the
 * next visit to "/".
 */
type Props = {
  to: Locale;
  label: string;
  /** Shown instead of `label` on narrow phones ("EN"). */
  shortLabel?: string;
  ariaLabel: string;
};

/**
 * The current path is only known at request time on dynamic pages (order
 * links), so the switch streams in; until then it links to the other
 * language's home page.
 */
export function LanguageSwitch(props: Props) {
  return (
    <Suspense fallback={<Pill {...props} href={`/${props.to}`} />}>
      <PathAwareSwitch {...props} />
    </Suspense>
  );
}

function PathAwareSwitch(props: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const href = switchLocalePath(pathname, props.to);
  return (
    <Pill
      {...props}
      href={href}
      onClick={(event) => {
        event.preventDefault();
        document.cookie = `${LOCALE_COOKIE}=${props.to}; path=/; max-age=31536000; samesite=lax`;
        router.push(href + window.location.search);
      }}
    />
  );
}

function Pill({
  to,
  label,
  shortLabel,
  ariaLabel,
  href,
  onClick,
}: Props & { href: string; onClick?: (event: MouseEvent<HTMLAnchorElement>) => void }) {
  return (
    <a
      href={href}
      hrefLang={to}
      lang={to}
      aria-label={ariaLabel}
      className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white/70 px-4 text-sm font-bold text-ink no-underline ring-1 ring-ink/10 transition-colors hover:bg-white"
      onClick={onClick}
    >
      <GlobeIcon className="size-4 text-blue-600" />
      {shortLabel ? (
        <>
          <span className="sm:hidden">{shortLabel}</span>
          <span className="hidden sm:inline">{label}</span>
        </>
      ) : (
        label
      )}
    </a>
  );
}
