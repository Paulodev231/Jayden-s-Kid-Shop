import "server-only";

import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { supabaseUrl } from "@/lib/env";
import { supabaseServiceRoleKey } from "@/lib/env.server";

/**
 * Service-role client. BYPASSES ROW LEVEL SECURITY.
 *
 * The only module in the codebase allowed to use SUPABASE_SERVICE_ROLE_KEY.
 * `import "server-only"` fails the build if a Client Component reaches it.
 *
 * Use it for:
 *   - creating orders (after recomputing every price from the database)
 *   - reading one order by its access_token for the customer's order page
 *   - admin reads/writes, *after* the caller has been verified as an admin
 *
 * Never return its raw results to the browser without picking the fields the
 * page needs.
 */
export function getAdminSupabase() {
  return createClient<Database>(supabaseUrl(), supabaseServiceRoleKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
