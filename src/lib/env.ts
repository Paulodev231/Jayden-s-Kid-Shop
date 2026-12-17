/**
 * Public environment. Safe in the browser: these values are inlined into the
 * client bundle at build time, so each must be referenced literally as
 * `process.env.NEXT_PUBLIC_*` for Next.js to find it.
 *
 * Server-only secrets live in `env.server.ts`, never here.
 */

function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `Missing environment variable ${name}. See .env.example for the full list.`,
    );
  }
  return value;
}

/**
 * The project URL without a trailing slash or stray spaces. Pasted as
 * "https://xyz.supabase.co/", it would make photo addresses "...co//storage/..."
 * which the image resizer refuses (blank photos on the site).
 */
export function supabaseUrl(): string {
  return required("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, ""));
}

/** The anon / publishable key. Row Level Security is what protects data. */
export function supabaseAnonKey(): string {
  return required(
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

/**
 * Absolute site URL, used in emails, metadata and the sitemap. Forgiving
 * about how it was typed in Vercel: "www.example.com", "example.com/" and
 * " https://example.com " all work. Anything unusable falls back to the
 * Vercel address rather than stopping the build.
 */
export function siteUrl(): string {
  let explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/^["']|["']$/g, "").replace(/\/+$/, "");
  if (explicit) {
    if (!/^https?:\/\//i.test(explicit)) explicit = `https://${explicit}`;
    try {
      return new URL(explicit).origin;
    } catch {
      // not a web address: use the fallback below
    }
  }
  // Vercel sets this on every deployment (preview and production).
  const vercel = process.env.NEXT_PUBLIC_VERCEL_URL;
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}
