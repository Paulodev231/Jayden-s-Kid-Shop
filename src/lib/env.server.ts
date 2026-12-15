import "server-only";

/**
 * Server-only environment. `import "server-only"` makes the build fail if
 * anything that reaches a Client Component imports this file.
 *
 * Never prefix these with NEXT_PUBLIC_.
 */

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing environment variable ${name}. See .env.example for the full list.`,
    );
  }
  return value;
}

/** Bypasses Row Level Security. Only `lib/supabase/admin.ts` may read it. */
export function supabaseServiceRoleKey(): string {
  return required("SUPABASE_SERVICE_ROLE_KEY");
}

/** Email is off until the shop address exists. Flip with EMAIL_ENABLED=true. */
export function emailEnabled(): boolean {
  return process.env.EMAIL_ENABLED === "true";
}
