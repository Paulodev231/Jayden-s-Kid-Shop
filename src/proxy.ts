import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_COOKIE, defaultLocale, isLocale } from "@/i18n/config";

/**
 * Runs before every matched request.
 *
 * Storefront: any path without a locale prefix is redirected to one. French
 * is the default; an explicit earlier choice (cookie set by the header
 * switch) wins. We deliberately do not guess from Accept-Language: the brief
 * says French by default, and a predictable rule is easier to support.
 *
 * Admin auth is added here in phase 2.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const first = pathname.split("/")[1];

  if (isLocale(first)) return NextResponse.next();

  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale = isLocale(saved) ? saved : defaultLocale;

  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    // Everything except Next internals, API/auth routes, the admin (its own
    // root layout, not localised) and files with an extension (robots.txt,
    // sitemap.xml, icons, manifest).
    "/((?!_next/|api/|admin/|admin$|auth/|.*\\..*).*)",
  ],
};
