"use client";

import { usePathname, useRouter } from "next/navigation";
import { GlobeIcon } from "@/components/icons";
import { LOCALE_COOKIE, type Locale, switchLocalePath } from "@/i18n/config";

/**
 * Switches language on the current page, keeping the path and query string
 * (so a filtered shop page stays filtered), and remembers the choice for the
 * next visit to "/".
 */
export function LanguageSwitch({
  to,
  label,
  ariaLabel,
}: {
  to: Locale;
  label: string;
  ariaLabel: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const href = switchLocalePath(pathname, to);

  return (
    <a
      href={href}
      hrefLang={to}
      lang={to}
      aria-label={ariaLabel}
      className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-bold text-ink no-underline ring-1 ring-line transition-colors hover:bg-surface"
      onClick={(event) => {
        event.preventDefault();
        document.cookie = `${LOCALE_COOKIE}=${to}; path=/; max-age=31536000; samesite=lax`;
        router.push(href + window.location.search);
      }}
    >
      <GlobeIcon className="size-4 text-blue-600" />
      {label}
    </a>
  );
}
