import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/lib/database.types";
import { supabaseAnonKey, supabaseUrl } from "@/lib/env";

/**
 * Cookie-bound server client, acting as the signed-in user (anon key + their
 * session). Use in admin Server Components, Server Actions and Route Handlers
 * to find out *who* is asking. Reading cookies makes the caller dynamic, so
 * keep it out of cached storefront code; use `public.ts` there.
 */
export async function getServerSupabase() {
  const cookieStore = await cookies();

  return createServerClient<Database>(supabaseUrl(), supabaseAnonKey(), {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Called from a Server Component, where cookies are read-only.
          // The proxy refreshes the session on every admin request, so this
          // is safe to ignore.
        }
      },
    },
  });
}
