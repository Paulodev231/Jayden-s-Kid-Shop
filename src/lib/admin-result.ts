import "server-only";

import { InvalidInput } from "@/lib/validate";

export type ActionFailure = { ok: false; error: string };
export type ActionResult = { ok: true } | ActionFailure;

type DbError = { code?: string; message?: string } | null | undefined;

/**
 * Turns a database error into a sentence the owner can act on.
 * `inUse` explains what to do when a row is still referenced elsewhere.
 */
export function dbFailure(error: DbError, inUse?: string): ActionFailure {
  const code = error?.code;
  const message = error?.message ?? "";
  if (message.includes("not_admin") || code === "42501") {
    return { ok: false, error: "Your session has expired. Sign in again, then retry." };
  }
  if (code === "23503") {
    return { ok: false, error: inUse ?? "This is still in use elsewhere, so it can't be removed." };
  }
  if (code === "23502") {
    // NOT NULL on price/size group: the database predates "finish later".
    return {
      ok: false,
      error:
        "Add a price and sizes before saving. (To save items without them, run supabase/schema.sql again: README step 3.)",
    };
  }
  if (code === "23505") return { ok: false, error: "Something with this name already exists." };
  if (code === "23514" || code === "22P02") {
    return { ok: false, error: "One of the values isn't allowed. Check the form and try again." };
  }
  if (message.includes("size_option_not_in_product_size_group")) {
    return { ok: false, error: "A size doesn't belong to the chosen size group. Reload and try again." };
  }
  if (message.includes("invalid_image_path")) {
    return { ok: false, error: "A photo didn't upload correctly. Remove it and add it again." };
  }
  console.error("[admin] database error", code, message);
  return { ok: false, error: "Couldn't save. Check your connection and try again." };
}

/** Wraps validation so a bad field becomes a friendly message, not a crash. */
export async function guarded<T>(fn: () => Promise<T>): Promise<T | ActionFailure> {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof InvalidInput) return { ok: false, error: error.message };
    throw error;
  }
}
