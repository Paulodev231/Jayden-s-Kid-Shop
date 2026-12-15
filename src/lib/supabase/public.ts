import "server-only";

import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { supabaseAnonKey, supabaseUrl } from "@/lib/env";

/**
 * Cookie-less anon client for public catalogue reads (products, categories,
 * sizes, delivery zones, public store settings). Because it reads no request
 * data it can run inside `"use cache"`, so storefront pages are served from a
 * prerendered shell and refreshed by tag when the owner edits the catalogue.
 */
export function getPublicSupabase() {
  return createClient<Database>(supabaseUrl(), supabaseAnonKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
