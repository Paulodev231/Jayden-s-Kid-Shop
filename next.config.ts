import type { NextConfig } from "next";

// Product images are served from Supabase Storage. Derive the host from the
// project URL so preview and production need no extra configuration.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL)
  : undefined;
const supabaseHost = supabaseUrl?.hostname;
// Only true when developing against Supabase running on this computer
// (`npx supabase start`). Never the case on Vercel.
const localSupabase = supabaseHost === "127.0.0.1" || supabaseHost === "localhost";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  experimental: {
    // One 404 page for unknown URLs (the shop and the admin have separate
    // root layouts). See src/app/global-not-found.tsx.
    globalNotFound: true,
  },
  images: {
    // AVIF first: smallest files on slow mobile data.
    formats: ["image/avif", "image/webp"],
    // Photo paths never change (a new photo gets a new name), so resized
    // copies can be kept for a month. Fewer sizes = fewer resizes counted
    // against Vercel's free image quota.
    minimumCacheTTL: 2678400,
    deviceSizes: [640, 828, 1080, 1280],
    imageSizes: [64, 96, 160, 256, 384],
    remotePatterns: supabaseHost
      ? [
          {
            protocol: localSupabase ? "http" : "https",
            hostname: supabaseHost,
            port: localSupabase ? supabaseUrl?.port : undefined,
            pathname: "/storage/v1/object/public/**",
          },
        ]
      : [],
    dangerouslyAllowLocalIP: localSupabase,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
