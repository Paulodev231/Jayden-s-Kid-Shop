# Jayden's Kids Shop

Online shop for a children's clothing retailer in Cameroon. Customers pay by
Mobile Money themselves; the owner confirms payment by hand in the admin.

Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS 4 ·
Supabase (Postgres, Auth, Storage) · Vercel · Resend.

## Local setup

```bash
npm install
cp .env.example .env.local   # fill in the Supabase values
npm run dev                  # http://localhost:3000 -> redirects to /fr
```

The holding page builds and runs without any environment variables.

## Deploying to Vercel

1. Vercel -> Add New -> Project -> import this GitHub repository. Framework is
   detected as Next.js; no build settings to change.
2. Project Settings -> Environment Variables: add everything from
   `.env.example` for Production and Preview. `SUPABASE_SERVICE_ROLE_KEY` must
   **not** be prefixed `NEXT_PUBLIC_`.
3. Every push to a branch gets a preview URL; `main` deploys to production.

## Layout

```
src/
  proxy.ts                 locale redirect (/ -> /fr); admin auth from phase 2
  app/[lang]/              storefront, French default, /fr and /en
  i18n/                    locale config + fr/en JSON dictionaries
  lib/
    env.ts                 public env (NEXT_PUBLIC_*)
    env.server.ts          server-only env (service role key, email flag)
    money.ts               integer FCFA -> "8 500 FCFA"
    phone.ts               Cameroonian mobile validation / tel: / WhatsApp links
    supabase/
      browser.ts           anon, browser: admin login + image uploads
      server.ts            anon + user's session cookie: "who is asking"
      public.ts            anon, no cookies: cacheable catalogue reads
      admin.ts             SERVICE ROLE, server-only: orders, admin writes
```

## Build phases

1. Setup and holding page (done)
2. Admin auth
3. Admin catalogue (sizes, categories, products, image upload)
4. Storefront catalogue
5. Cart and checkout
6. Admin orders
7. Email
8. Polish
