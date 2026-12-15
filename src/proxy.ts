import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_COOKIE, defaultLocale, isLocale } from "@/i18n/config";
import type { Database } from "@/lib/database.types";

/**
 * Runs before every matched request.
 *
 * /admin/*   - refreshes the Supabase session and lets only users listed in
 *              the `admins` table through. Everyone else goes to the login.
 *              (Pages and Server Actions check again: see lib/auth.ts.)
 *
 * everything - redirected to a locale prefix if it has none. French is the
 * else        default; an explicit earlier choice (cookie set by the header
 *              switch) wins. We deliberately do not guess from
 *              Accept-Language: a predictable rule is easier to support.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return adminGate(request);
  }

  const first = pathname.split("/")[1];
  if (isLocale(first)) return NextResponse.next();

  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale = isLocale(saved) ? saved : defaultLocale;

  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

async function adminGate(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    return new NextResponse(
      "Admin unavailable: Supabase is not connected yet. Add the environment variables (README, step 9) and redeploy.",
      { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } },
    );
  }

  // Standard @supabase/ssr pattern: refreshed session cookies are written to
  // both the request (for this render) and the response (for the browser).
  let response = NextResponse.next({ request });
  const supabase = createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        for (const [header, value] of Object.entries(headers ?? {})) {
          response.headers.set(header, value);
        }
      },
    },
  });

  const isLoginPage = request.nextUrl.pathname === "/admin/login";

  // Redirect while keeping any refreshed session cookies.
  const redirectTo = (path: string, search?: Record<string, string>) => {
    const target = request.nextUrl.clone();
    target.pathname = path;
    target.search = search ? `?${new URLSearchParams(search)}` : "";
    const redirect = NextResponse.redirect(target);
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  };

  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;

  if (!userId) {
    return isLoginPage
      ? response
      : redirectTo("/admin/login", { next: request.nextUrl.pathname });
  }

  const { data: admin } = await supabase
    .from("admins")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();

  if (!admin) {
    return isLoginPage ? response : redirectTo("/admin/login", { error: "not_admin" });
  }

  return isLoginPage ? redirectTo("/admin") : response;
}

export const config = {
  matcher: [
    // Everything except Next internals, API/auth routes and files with an
    // extension (robots.txt, sitemap.xml, icons, the admin manifest).
    "/((?!_next/|api/|auth/|.*\\..*).*)",
  ],
};
