import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { getServerSupabase } from "@/lib/supabase/server";

export type AdminUser = { id: string; email: string | null };

/**
 * The signed-in user, if and only if they are in the `admins` table.
 *
 * The proxy already turns non-admins away from /admin, but every admin page
 * and Server Action checks again here: a Server Action is a public endpoint
 * that can be called directly, without going through any page.
 *
 * `getClaims` verifies the session token's signature; it does not trust the
 * cookie blindly. The admins lookup uses the user's own session, so RLS only
 * lets them see their own row.
 */
export const getAdminUser = cache(async (): Promise<AdminUser | null> => {
  const supabase = await getServerSupabase();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;

  const { data: row } = await supabase
    .from("admins")
    .select("user_id")
    .eq("user_id", data.claims.sub)
    .maybeSingle();

  return row ? { id: data.claims.sub, email: data.claims.email ?? null } : null;
});

/** Use at the top of every admin page and admin Server Action. */
export async function requireAdmin(): Promise<AdminUser> {
  const user = await getAdminUser();
  if (!user) redirect("/admin/login");
  return user;
}

/**
 * Where to go after login. Only paths inside /admin are accepted, so a link
 * like /admin/login?next=https://evil.example can't bounce her elsewhere.
 */
export function safeAdminPath(next: unknown): string {
  if (typeof next !== "string") return "/admin";
  if (!/^\/admin(\/[A-Za-z0-9\-_/]*)?$/.test(next)) return "/admin";
  if (next.startsWith("/admin/login")) return "/admin";
  return next;
}
