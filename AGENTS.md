<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project rules — Jayden's Kids Shop

Non-negotiable. Getting these wrong leaks customer names, phones and addresses.

1. `SUPABASE_SERVICE_ROLE_KEY` is read only in `src/lib/env.server.ts` and used only via `src/lib/supabase/admin.ts`. Both import `server-only`. Never `NEXT_PUBLIC_`.
2. Orders are created server-side only. The browser sends product/variant ids and quantities; the server re-reads every price and computes the total. Ignore any price or total from the browser.
3. Never query `orders` or `order_items` from the browser. Do not add RLS policies to them. Customers see their order via a server route keyed on `access_token`.
4. Validate every input server-side, even if the UI validates it too.
5. Money is integer FCFA. Format with `formatFCFA` (`src/lib/money.ts`). Never floats.
6. Sizes sort by `size_options.position`, never alphabetically.
7. Payment networks are driven by `store_settings`. Never hardcode "MTN" or "Orange" in markup or copy. The WhatsApp number also comes from `store_settings.whatsapp_number`; WhatsApp buttons render nothing when it is empty. Delivery zones are optional: with none, `create_order` takes a null zone and delivery is agreed by phone.
8. Never invent business facts. Write `[NEEDS FACT: ...]` instead.
9. Brand colours come from the logo (`globals.css`). `blue-500` fails contrast as text: use `text-blue-600` for text, `blue-500` for fills (or bold text 19px+). On tinted backgrounds use `pink-600` for pink text.
10. The database is defined in `supabase/schema.sql` (tested by `supabase/tests/`). Orders are created only via the `create_order` SQL function. Regenerate `src/lib/database.types.ts` after schema changes.
11. Admin is English, mobile-first; forms use controlled inputs + `useSafeAction` so a dropped connection never loses typed input. Every admin page and Server Action calls `requireAdmin()`.
12. Cache Components is on: catalogue reads use `getPublicSupabase()` inside `"use cache"`; anything reading cookies sits behind `<Suspense>`.
13. Any admin change that affects what shoppers see (products, stock, sizes, categories, zones, settings, cancellations) calls `updateTag` for the matching tag in `src/lib/shop.ts`. Prices stored in the browser cart are for display only; `quoteCart` and `create_order` re-read them.
