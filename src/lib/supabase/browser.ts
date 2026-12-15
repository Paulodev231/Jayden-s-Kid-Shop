"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/lib/database.types";
import { supabaseAnonKey, supabaseUrl } from "@/lib/env";

/**
 * Browser client, anon key only. Used by the admin for auth (login) and for
 * uploading compressed images straight to Storage. Everything it can touch is
 * governed by RLS. It must never be used to read `orders`: there is
 * deliberately no anon policy on that table.
 */
let client: ReturnType<typeof createBrowserClient<Database>> | undefined;

export function getBrowserSupabase() {
  client ??= createBrowserClient<Database>(supabaseUrl(), supabaseAnonKey());
  return client;
}
