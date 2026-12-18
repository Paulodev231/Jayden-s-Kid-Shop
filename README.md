# Jayden's Kids Shop

The online shop for Jayden's Kids Shop, Carrefour Jouvence, Yaoundé.
Customers order from their phone and pay by Mobile Money; the owner checks
the money arrived and manages everything from an admin app on her phone.

**Where we are:** the whole shop is built. Customers can browse, check the
size guide, order and see how to pay; the owner confirms payments and sends
orders from the admin on her phone. What's left is the shop's real content:
products, photos, sizes, the Mobile Money number and the WhatsApp number (step 12),
and the open questions in **Before opening** below.

> **Already set up before?** This update **needs a database change**: run
> `supabase/schema.sql` again (step 3, it is safe to re-run). It adds
> **colours** to products (and, from earlier updates, saving a product with
> just a photo, **Girls / Boys**, the WhatsApp number and optional delivery
> zones). The shop keeps working until you do; only saving colours waits for
> it. The code is already on `main`, so Vercel rebuilds by itself.

---

# Setup guide: from zero to live

**You do not need to install anything on your computer.** Everything below is
done in a web browser, using three free accounts:

| Service | What it does for the shop | Cost to start |
|---|---|---|
| **GitHub** | Stores the code (you already have this) | Free |
| **Supabase** | The database: products, orders, photos, admin login | Free |
| **Vercel** | Puts the website on the internet | Free |

Set aside about **45 minutes**. Do the steps in order. Each one says what you
should see when it worked. Words in **bold** are the exact buttons or menu
names to look for (these websites sometimes move buttons around; if one isn't
exactly where described, look for the same words nearby).

> 🔒 **Two things to keep secret:** your Supabase **database password** and
> the Supabase **Secret key**. Never paste them in a chat, an email or a
> WhatsApp message. Keep them in a password manager or a private note.

---

## Step 1: Put the latest code on the main branch

The code is built on a separate branch first. Vercel publishes whatever is
on the `main` branch, so merge it in.

1. Open https://github.com/Paulodev231/Jayden-s-Kid-Shop
2. You'll see a yellow bar: *"claude/hopeful-hawking-kt7t42 had recent
   pushes"*. Click **Compare & pull request**.
   (No yellow bar? Click **Pull requests** → **New pull request**, set
   *compare* to `claude/hopeful-hawking-kt7t42`, then **Create pull request**.)
3. Click **Create pull request**, then **Merge pull request**, then
   **Confirm merge**.

✅ **It worked if** the page says *"Pull request successfully merged"*.

Repeat this step whenever new work is ready on that branch.

---

## Step 2: Create the Supabase project (the database)

1. Go to https://supabase.com and click **Start your project**. Sign in with
   **Continue with GitHub**.
2. Click **New project**. If asked for an organization, create one (any name,
   e.g. *Jayden's Kids Shop*, plan **Free**).
3. Fill in:
   - **Project name:** `jaydens-kids-shop`
   - **Database password:** click **Generate a password**, then **copy it
     and save it somewhere private**. You won't need it often, but you can't
     see it again.
   - **Region:** **West EU (Paris)**. It's the closest to Cameroon. If
     Paris isn't listed, choose **Central EU (Frankfurt)**.
4. Click **Create new project** and wait 1–2 minutes.

✅ **It worked if** you see your project's home page with no "setting up"
message.

---

## Step 3: Create the database tables

This step creates the database tables, the security rules and the photo
storage.

1. In GitHub, open the file **`supabase/schema.sql`**
   (https://github.com/Paulodev231/Jayden-s-Kid-Shop/blob/main/supabase/schema.sql).
2. Click the **Copy raw file** button (two overlapping squares, top right of
   the file).
3. In Supabase, in the left menu, click **SQL Editor**, then **+ New query**.
4. Click in the big empty box, paste (**Ctrl+V**, or **⌘V** on a Mac), then
   click **Run** (bottom right).
5. Supabase may warn *"Potential issue detected: destructive operation"*.
   That's expected: the file is written so it can safely be run twice. Click
   **Run this query**.

✅ **It worked if** the bottom panel says **Success. No rows returned**.

**When an update says "run schema.sql again"**, do this same step with the
new file. It never deletes your products, orders or settings.

---

## Step 4: Turn on automatic cancelling of unpaid orders

Unpaid orders are cancelled automatically (after 24 hours, adjustable later),
and their items go back into stock.

1. Open **`supabase/cron.sql`** in GitHub
   (https://github.com/Paulodev231/Jayden-s-Kid-Shop/blob/main/supabase/cron.sql)
   and click **Copy raw file**.
2. In Supabase: **SQL Editor** → **+ New query** → paste → **Run**.

✅ **It worked if** the result shows a single number (the job id).

❌ **If you get an error mentioning `pg_cron`:** in the left menu go to
**Integrations** → **Cron** → **Enable**, then run the query again.

---

## Step 5: Stop strangers creating accounts

Only the owner should be able to log in.

1. In Supabase, left menu: **Authentication** → **Sign In / Providers**.
2. Turn **off** **Allow new users to sign up**. Click **Save changes**.
   (Leave the **Email** provider itself turned on. That's how the owner logs in.)

✅ **It worked if** the switch stays off after you reload the page.

---

## Step 6: Create the owner's login

1. **Authentication** → **Users** → **Add user** → **Create new user**.
2. Enter the owner's **email** and a **strong password** (at least 12
   characters; a short sentence works well).
3. Make sure **Auto Confirm User** is ticked. Click **Create user**.

✅ **It worked if** the email appears in the users list.

---

## Step 7: Make that login an admin

Creating a user isn't enough: the shop only lets in users on its admin list.

1. **SQL Editor** → **+ New query**, and paste this, **replacing the email**
   with the one from step 6 (keep the quote marks):

   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'owner@example.com';
   ```

2. Click **Run**.
3. Check it: new query, paste and run:

   ```sql
   select u.email from public.admins a join auth.users u on u.id = a.user_id;
   ```

✅ **It worked if** the second query shows the owner's email.
If it shows nothing, the email in step 7.1 didn't exactly match step 6.

---

## Step 8: Copy the three connection values

The website needs three values to talk to the database. Open a private note
and collect them:

1. In Supabase, click **Project Settings** (gear icon, bottom of the left menu).
2. **Data API** (or **API**): copy the **Project URL**. It looks like
   `https://abcdefghijk.supabase.co`.
3. **API Keys**:
   - copy the **Publishable key** (starts with `sb_publishable_`)
   - under **Secret keys**, click the eye icon / **Reveal** and copy the
     **Secret key** (starts with `sb_secret_`). 🔒 This one is secret.

   *If you only see **anon** and **service_role** keys (a "Legacy" tab),
   those work too: **anon** = publishable, **service_role** = secret.*

---

## Step 9: Put the website online with Vercel

1. Go to https://vercel.com → **Sign Up** (or **Log In**) →
   **Continue with GitHub**. Choose the **Hobby** plan if asked.
2. Click **Add New…** → **Project**.
3. Find **Jayden-s-Kid-Shop** and click **Import**.
   (Not listed? Click **Adjust GitHub App Permissions** and allow Vercel to
   see this repository.)
4. **Before clicking Deploy**, open **Environment Variables** and add these
   three (name on the left exactly as written, value from step 8):

   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | the Project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | the Publishable key |
   | `SUPABASE_SERVICE_ROLE_KEY` | the Secret key 🔒 |

   Double-check there are no spaces before or after the values.
5. Click **Deploy** and wait 2–3 minutes.

✅ **It worked if** you see *"Congratulations!"* and a preview of the
coming-soon page. Click it: your shop is live at an address like
`https://jayden-s-kid-shop.vercel.app`.

---

## Step 10: Tell the site its own address

1. Copy your site's address from Vercel (the **Domains** line on the
   project page).
2. In Vercel: **Settings** → **Environment Variables** → add
   `NEXT_PUBLIC_SITE_URL` with that address (e.g.
   `https://jayden-s-kid-shop.vercel.app`, no `/` at the end) → **Save**.
3. **Deployments** tab → the **⋯** next to the top deployment → **Redeploy**.
4. In Supabase: **Authentication** → **URL Configuration** → set **Site URL**
   to the same address → **Save changes**.

> Every time you change an Environment Variable in Vercel, you must
> **Redeploy** (step 10.3) for the change to take effect.

---

## Step 11: Check everything works

1. Open your site address. You should see the shop's home page in French.
   Tap **EN** at the top: it should switch to English. (Until products are
   added in step 12, the shop is empty.)
2. Add `/admin` to the address (e.g. `https://jayden-s-kid-shop.vercel.app/admin`).
   You should see the **Sign in** page.
3. Sign in with the owner's email and password from step 6.
   You should land on **Today**, with order counts and a **Shop setup**
   checklist.

---

## Step 12: Set up the shop (in the admin, on the phone)

The **Today** screen shows a **Shop setup** checklist; tap any item to go
straight to it. In this order:

1. **More → Settings.** Enter the **MTN MoMo number** that receives payments
   and the **name on that account**, exactly as customers see it when they
   send money. Leave **Orange Money** empty until there is a number: the shop
   only shows networks that have one. Check the address and phone numbers,
   Enter the **WhatsApp number** (the green buttons on the site stay hidden
   until it is set). Choose when unpaid orders are cancelled, then tap **Save**.
2. **More → Delivery zones: optional, you can skip it.** With no zones, the
   customer pays only for the clothes and you agree the delivery fee and time
   with them by phone or WhatsApp. If you ever add zones, the customer picks
   one at checkout and its fee is added to what they pay.
3. **Sizes: nothing to set up.** Each item has its own sizes, entered on
   the item itself (step 5).
4. **More → Categories** (optional). For example *Robes*, *Ensembles*.
5. **Products → Add.** Tap **Add photos** and pick the photos of **one**
   garment (front, back, details). Each photo is made smaller on the phone
   (so it uploads fast on mobile data) and uploads with its own progress
   bar. If one fails, tap **Retry** on that photo only. Then tap **Create**.
   That's enough: a photo or a name is all it needs to be saved.
   - The card at the top always shows **which product you are editing**
     (its photo, name and price) and stays there while you scroll.
   - The steps are numbered: **1 Photos, 2 Name and price, 3 Girls or boys,
     4 Sizes and stock**. Description, fabric, care and the English text are
     under **More details**, all optional.
   - Come back any time from **Products** to finish it. Unfinished products
     say what they still need in pink (*To finish: name, price*).
   - **Sizes and stock**: tap **Add a size**, type the **age** (*3* to *4*,
     with **Years**, or *0* to *6* with **Months**), the **height in cm** if
     you know it (*98* to *104*, optional) and **how many you have**. Tap
     **Add another size** for the next one: it fills in the next age for you.
     Customers see *3–4 ans* and the height in the item's size table and in
     the **Size guide**, which is built from your items automatically. Sizes
     are put in age order when you save.
   - **Colours (optional)**, step 5: tap a suggestion (*+ Rose*, *+ Bleu*…) or
     type one (*Bleu ciel*) and tap **Add**. Customers then pick their
     preferred colour before the size, and you see it on the order
     (*Colour: Rose*). Stock stays per size: if that colour has run out, call
     or WhatsApp the customer. Leave it empty for a one-colour item.
   - New products are **hidden**. The **In the shop** box lists what's needed
     before one can be shown (a photo, a name, a price and sizes); the switch
     turns on once all four are ticked.
   - **Girls / Boys / Both**: customers can filter the shop by girls or boys,
     and the home page shows a Girls tile and a Boys tile. *Both* appears in
     both.
6. **Lots of new stock? Products → Add many at once.** Pick up to 30 photos,
   **one per garment**. Each photo becomes its own hidden item. Optionally tap
   *Girls* / *Boys* / *Both* and a category to apply to all of them, then tap
   **Create**. You land on the **To finish** list:
   - Tap the first item. The card at the top says **EDITING** with that
     item's photo, and the pink bar says *To finish: item 1 of 12*.
   - Type its name and price (and sizes when you have them), then tap
     **Save and next**: it saves and opens the next unfinished item.
   - Back on **Products**, the item you were last on is outlined in pink
     with **Just edited**, so you never lose your place.
   - Extra photos of the same garment (the back, details) are added from
     that item's own page.

✅ **It worked if** every item in the **Shop setup** checklist has a tick.

**If the phone closes or the page reloads while editing a product**, open it
again: it offers to **Restore** what you had typed.

Then open the shop on a phone, add something to the cart and go as far as
the checkout page, to see what customers see.

---

## Step 13: Daily use: handling orders

What happens when a customer orders:

1. They pick a size, fill in their name, phone and address, tick the
   no-returns box and tap **Valider la commande**. The items are now
   **reserved** (taken out of stock).
2. Their order page shows the amount, your MoMo number and the order
   reference (e.g. **#1042**), each with a **Copy** button, plus a
   **WhatsApp** button that opens a chat with you about that order.
3. After sending the money they tap **I have sent the payment**.

What the owner does, from **Today** in the admin:

- **Check payment** (pink card) = customers who say they paid. Open the
  order, look in your Mobile Money app for that amount (and the reference),
  then tap **Money received: mark as paid**. If nothing arrived, tap
  **Not received yet**.
- **Unpaid** = orders still waiting for money. If they are not paid in time
  (Settings → *Cancel unpaid orders after*), they cancel themselves and the
  items go back in stock.
- After paying: **Mark as sent for delivery**, then **Mark as delivered**.
- **Cancel order** puts the items back in stock.
- Each order has **Call** and **WhatsApp** buttons for the customer, and
  **Copy link** to resend them their order page. Use them to agree the
  delivery fee and time (the amount they paid does **not** include delivery
  when you have no delivery zones).

The customer's order page updates by itself, so they always see where
their order is.

---

## Step 14 (optional, later): Order emails

Emails are **off**: the shop works fully without them. To turn them on, the
shop needs an email address on its own domain (e.g. `commandes@jaydenskids.cm`).

1. Create a free account at **resend.com**, add and verify the domain (Resend
   shows the DNS records to add), then create an **API key**.
2. In Vercel → **Settings** → **Environment Variables**, add:

   | Name | Value |
   |---|---|
   | `EMAIL_ENABLED` | `true` |
   | `RESEND_API_KEY` | the key from Resend (keep it secret) |
   | `EMAIL_FROM` | e.g. `Jayden's Kids Shop <commandes@your-domain>` |
   | `OWNER_EMAIL` | where new-order alerts go |

3. **Redeploy**. The owner then gets an email for each new order and each
   "I have sent the payment"; customers who gave an email get their order
   details and status updates.

### Put the admin on the owner's phone home screen

Open the `/admin` address on her phone, then:
- **Android (Chrome):** tap **⋮** → **Add to Home screen** (or **Install app**).
- **iPhone (Safari):** tap **Share** (square with an arrow) → **Add to Home Screen**.

It opens like an app, with the shop's logo as the icon.

---

## Good to know

- **Updates go live automatically.** Every time new code is merged into
  `main` (step 1), Vercel rebuilds the site within a few minutes.
- **Supabase's free plan pauses a project after 7 days with no visitors.**
  You'll get an email and can wake it with one click. Once the shop is open,
  real customer traffic keeps it awake. The **Pro** plan ($25/month) never
  pauses.
- **Vercel's free Hobby plan is meant for non-commercial use.** It's fine
  for building and testing. Before the shop starts taking real orders, move
  to **Pro** ($20/month) under Vercel → **Settings** → **Billing**.
- **If a secret ever leaks** (the Secret key was pasted somewhere public):
  Supabase → **Project Settings** → **API Keys** → create a new secret key,
  delete the old one, update `SUPABASE_SERVICE_ROLE_KEY` in Vercel and
  **Redeploy**.

## Troubleshooting

| You see | What it means | Fix |
|---|---|---|
| *"Admin unavailable: Supabase is not connected yet"* | Vercel doesn't have the connection values | Step 9.4 / 10, then **Redeploy** |
| *"This account is not an admin"* | The login exists but isn't on the admin list | Step 7 (check the email matches exactly) |
| *"That email and password don't match"* | Wrong password, or user not confirmed | Supabase → **Authentication** → **Users** → click the user → **Send password recovery**, or delete and redo step 6 with **Auto Confirm** ticked |
| *"No connection to the server"* | The phone lost its connection | Check data/Wi-Fi and tap the button again; what you typed is kept |
| Vercel says the build failed | Something in the code or settings | Open the failed deployment, scroll to the red error, and send it to the developer |
| A photo says *"No connection. Tap Retry"* | Mobile data dropped during upload | Tap **Retry** on that photo when signal is back; the others are not affected |
| A photo says *"This photo format can't be read"* | Some phones save photos in a format browsers can't open | Take a screenshot of the photo and upload that, or change the camera setting to JPEG ("Most compatible" on iPhone) |
| *"Couldn't save"* after uploading photos to a product | `schema.sql` is older than the code | Step 3 again with the latest file |
| Your changes don't appear on the live site; Vercel → **Deployments** shows **Error**, and the log says *"The database is older than this code"* or *"column … does not exist"* | The code was updated but `schema.sql` wasn't re-run, so Vercel refuses to publish it (the previous version stays live) | Step 3 again with the latest file, then in Vercel → **Deployments**, open the top one → **⋯** → **Redeploy** |
| SQL error when running a file | Usually a partial copy | Make sure you used **Copy raw file**, and pasted into an *empty* query |
| Checkout says *"Online ordering opens very soon"* | No Mobile Money number | Step 12, item 1 |
| A change in the admin isn't on the shop yet | The shop keeps a copy for speed | Wait a minute and reload |
| A customer says they paid but it isn't in your MoMo app | Money not sent yet, or sent to the wrong number | Tap **Not received yet** and call them; their order stays reserved until it expires |
| Emails aren't arriving | Email is off, or the domain isn't verified in Resend | Step 14; check Vercel → **Logs** for lines starting `[email]` |

---

# For developers

Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS 4 ·
Supabase (Postgres, Auth, Storage) · Vercel · Resend (off by default).
Project rules, especially the security rules, are in **`AGENTS.md`**. Read it
before changing anything.

```bash
npm install
cp .env.example .env.local   # fill in Supabase values
npm run dev                  # http://localhost:3000 -> /fr
npm run lint && npm run typecheck && npm run build
```

**Database.** `supabase/schema.sql` is the source of truth; `supabase/cron.sql`
schedules expiry. Tests for pricing, stock, permissions, status rules and
expiry are in `supabase/tests/` (see its README). After changing the schema,
regenerate types against a database that has it applied:

```bash
DATABASE_URL=postgresql://... npm run db:types
```

For a full local Supabase (Docker): `npx supabase init`, copy `schema.sql` and
`cron.sql` into `supabase/migrations/`, then `npx supabase start`.

**Logo.** `design/logo-source.jpg` is the original. `design/process-logo.py`
brightens it, removes the background and writes the cut-outs used in
`src/assets/brand/` and `public/brand/`.

```
src/
  proxy.ts                 locale redirect (/ -> /fr); admin gate on /admin/*
  app/[lang]/              storefront (fr default, en)
    page.tsx               home
    shop/                  all products, filters by category / size (?c= ?size= ?sort=)
    p/[slug]/              product: gallery, sizes, size-guide sheet, add to cart
    size-guide/, contact/
    cart/, checkout/       cart in localStorage; checkout form
    order/[token]/         customer's order + payment page (keyed on access_token)
    shop-actions.ts        quoteCart, placeOrder, claimPayment (server)
  app/sitemap.ts, robots.ts, global-not-found.tsx
  app/admin/               admin: own root layout, English
    login/                 sign in
    (panel)/               signed-in screens
      (tabs)/              screens with the bottom tab bar: Today, Orders,
                           Products, More (+ Categories, Delivery)
      orders/[id]/         order detail + status buttons
      products/            product editor (new, [id])
      settings/            shop settings
    actions.ts             sign in / sign out
    catalogue-actions.ts   categories, delivery zones, reordering
    product-actions.ts     save / show-hide / delete product
    order-actions.ts       order status changes (paid, sent, delivered, cancel)
    settings-actions.ts    store settings
  components/              BrandLockup, LanguageSwitch, icons
    shop/                  storefront header/footer, cards, sheet, size table,
                           Heading (page titles), WhatsAppButton,
                           BottomNav (phone tab bar: Home, Shop, Sizes, Contact)
    admin/                 UI kit (ui.tsx), SaveBar, PhotoList, usePhotos
                           (compress + upload queue with per-photo retry)
  i18n/                    locale config + fr/en JSON dictionaries
  lib/
    auth.ts                getAdminUser / requireAdmin (every admin page + action)
    shop.ts                cached catalogue / settings / zones for the storefront
    cart.ts                client cart (ids + quantities; prices re-read on server)
    email.ts               Resend notifications, best-effort, behind EMAIL_ENABLED
    order-status.ts        admin labels and colours per status
    database.types.ts      generated from schema.sql
    env.ts, env.server.ts  public vs server-only environment
    image-compress.ts      in-browser resize to 1600px WebP, <= 250 KB
    validate.ts            server-side input checks for Server Actions
    money.ts               integer FCFA -> "8 500 FCFA"
    sizes.ts               per-item sizes: age labels ("3–4 ans"), age order
    phone.ts               Cameroonian mobile validation, tel:/WhatsApp links
    use-safe-action.ts     form submit that never loses typed input
    supabase/
      browser.ts           anon, in the browser: admin uploads
      server.ts            anon + user's session: "who is asking"
      public.ts            anon, no cookies: cacheable catalogue reads
      admin.ts             SERVICE ROLE, server-only: orders, admin data
supabase/
  schema.sql, cron.sql, tests/
```

## Build phases

1. ✅ Setup and holding page
2. ✅ Admin login, admin-only access, dashboard
3. ✅ Admin catalogue: sizes, categories, products, photo upload, settings
4. ✅ Storefront: home, shop, product pages, size guide, contact
5. ✅ Cart and checkout, payment instructions page
6. ✅ Admin orders
7. ✅ Email (built, off until step 14)
8. ✅ Polish: 404, sitemap, robots, end-to-end test of the order flow

**Tested end to end** (local Supabase, phone-size browser): a cart whose
prices were edited in the browser, and an order request with fake
`price`/`total` fields, are still charged the database price; an item that
sells out during checkout is refused; the payment page copies the amount,
number and reference; "I have sent the payment"; admin marks paid, sent,
delivered; cancelling and expiry put stock back; the anonymous key cannot
read orders.

## Before opening

Things only the shop can answer. The site works without them, but check
each one:

- **MoMo number and account name** customers pay to (Settings).
- **WhatsApp number** (Settings). The buttons appear once it is set.
- **Heights in cm** for each size (on each item, step 4): they make the size
  guide customers check before paying.
- **Category names** (More → Categories: add, rename, hide, reorder, delete).
- **Email**: optional, needs a domain (step 14).
