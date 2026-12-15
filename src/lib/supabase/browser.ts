"use client";

import { createBrowserClient } from "@supabase/ssr";
import { supabaseAnonKey, supabaseUrl } from "@/lib/env";

/**
 * Browser client, anon key only. Used by the admin for auth (login) and for
 * uploading compressed images straight to Storage. Everything it can touch is
 * governed by RLS. It must never be used to read `orders`: there is
 * deliberately no anon policy on that table.
 */
let client: ReturnType<typeof createBrowserClient> | undefined;

export function getBrowserSupabase() {
  client ??= createBrowserClient(supabaseUrl(), supabaseAnonKey());
  return client;
}
