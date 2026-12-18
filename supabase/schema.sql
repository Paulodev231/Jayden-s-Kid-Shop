-- =============================================================================
-- Jayden's Kids Shop - database schema
--
-- HOW TO RUN: Supabase dashboard -> SQL Editor -> New query -> paste this whole
-- file -> Run. Safe to run more than once.
--
-- Rules this schema enforces (see AGENTS.md):
--   * Money is integer FCFA. 8500 means 8 500 FCFA.
--   * Sizes are rows (size_groups -> size_options), sorted by `position`.
--   * Orders are created ONLY by public.create_order(), called from the server
--     with the service role. It re-reads every price from the database.
--   * orders / order_items have NO policies for anon or signed-in users. The
--     browser can never read them. Do not add policies to them.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- Admins
-- -----------------------------------------------------------------------------

create table if not exists public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- True when the signed-in user is in `admins`. Used by RLS policies below.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;


-- -----------------------------------------------------------------------------
-- Shared trigger: keep updated_at current
-- -----------------------------------------------------------------------------

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;


-- -----------------------------------------------------------------------------
-- Store settings (exactly one row, edited from the admin)
-- Payment networks are shown on the site ONLY when their number is set.
-- -----------------------------------------------------------------------------

create table if not exists public.store_settings (
  id                      boolean primary key default true check (id),
  shop_name               text not null default 'Jayden''s Kids Shop',
  address                 text,
  city                    text,
  contact_phones          text[] not null default '{}',
  shop_email              text,

  mtn_momo_number         text check (mtn_momo_number ~ '^6[0-9]{8}$'),
  mtn_payee_name          text,
  orange_money_number     text check (orange_money_number ~ '^6[0-9]{8}$'),
  orange_payee_name       text,

  -- Orders at or above this subtotal get free delivery. NULL = never free.
  free_delivery_threshold integer check (free_delivery_threshold > 0),
  -- Unpaid orders are cancelled automatically after this many minutes.
  order_expiry_minutes    integer not null default 1440
                          check (order_expiry_minutes between 15 and 10080),

  updated_at              timestamptz not null default now()
);

-- Added after launch setup: the number customers can message on WhatsApp.
alter table public.store_settings
  add column if not exists whatsapp_number text check (whatsapp_number ~ '^6[0-9]{8}$');

drop trigger if exists store_settings_touch on public.store_settings;
create trigger store_settings_touch before update on public.store_settings
  for each row execute function public.touch_updated_at();

-- Confirmed facts only. MoMo number and payee name are set in the admin.
insert into public.store_settings (id, address, city, contact_phones)
values (true, 'Carrefour Jouvence', 'Yaoundé', array['671250447', '652792974'])
on conflict (id) do nothing;


-- -----------------------------------------------------------------------------
-- Catalogue
-- Every *_fr / *_en pair: at least one must be filled; the site falls back to
-- the other language rather than showing nothing.
-- -----------------------------------------------------------------------------

create table if not exists public.categories (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name_fr    text,
  name_en    text,
  position   integer not null default 0,
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  check (coalesce(name_fr, '') <> '' or coalesce(name_en, '') <> '')
);

create table if not exists public.size_groups (
  id         uuid primary key default gen_random_uuid(),
  name_fr    text,
  name_en    text,
  position   integer not null default 0,
  created_at timestamptz not null default now(),
  check (coalesce(name_fr, '') <> '' or coalesce(name_en, '') <> '')
);

-- One row per size the owner sells, e.g. "3-4 ans" / "3-4 yrs".
-- Measurements feed the size guide. Always ORDER BY position.
create table if not exists public.size_options (
  id            uuid primary key default gen_random_uuid(),
  size_group_id uuid not null references public.size_groups (id) on delete cascade,
  label_fr      text,
  label_en      text,
  position      integer not null default 0,
  height_min_cm integer check (height_min_cm > 0),
  height_max_cm integer check (height_max_cm > 0),
  chest_cm      integer check (chest_cm > 0),
  waist_cm      integer check (waist_cm > 0),
  created_at    timestamptz not null default now(),
  check (coalesce(label_fr, '') <> '' or coalesce(label_en, '') <> ''),
  check (height_min_cm is null or height_max_cm is null or height_min_cm <= height_max_cm)
);
create index if not exists size_options_group_position on public.size_options (size_group_id, position);

create table if not exists public.products (
  id             uuid primary key default gen_random_uuid(),
  slug           text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name_fr        text,
  name_en        text,
  description_fr text,
  description_en text,
  fabric_fr      text,
  fabric_en      text,
  care_fr        text,
  care_en        text,
  category_id    uuid references public.categories (id) on delete set null,
  -- Size group and price may be filled in later; see products_ready_to_show.
  size_group_id  uuid references public.size_groups (id) on delete restrict,
  price          integer check (price > 0 and price <= 10000000),
  badge          text check (badge in ('new', 'bestseller')),
  -- Who it is for: girls, boys or both. Optional; used by the shop filter.
  audience       text check (audience in ('girls', 'boys', 'both')),
  -- New products start hidden, so the owner can finish them before they show.
  is_active      boolean not null default false,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- Updates for databases created before details became optional: a product
-- can be saved with just a photo or a name and finished later. It can only be
-- shown in the shop once it has a name, a price and a size group.
alter table public.products alter column size_group_id drop not null;
alter table public.products alter column price drop not null;
alter table public.products add column if not exists audience text
  check (audience in ('girls', 'boys', 'both'));
alter table public.products drop constraint if exists products_check;
alter table public.products drop constraint if exists products_ready_to_show;
alter table public.products add constraint products_ready_to_show check (
  not is_active or (
    price is not null
    and size_group_id is not null
    and (coalesce(name_fr, '') <> '' or coalesce(name_en, '') <> '')
  )
);
-- Colours an item comes in, as the owner types them ("Rose", "Bleu ciel").
-- Empty: no colour choice. Stock stays per size; the buyer's preferred
-- colour is saved on the order line and checked in create_order.
alter table public.products add column if not exists colors text[] not null default '{}';
alter table public.products drop constraint if exists products_colors_check;
alter table public.products add constraint products_colors_check check (cardinality(colors) <= 12);
create index if not exists products_active_created on public.products (is_active, created_at desc);
create index if not exists products_category on public.products (category_id);

drop trigger if exists products_touch on public.products;
create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();

-- Stock per product per size. A size with stock 0 is shown greyed, not hidden.
create table if not exists public.product_variants (
  id             uuid primary key default gen_random_uuid(),
  product_id     uuid not null references public.products (id) on delete cascade,
  size_option_id uuid not null references public.size_options (id) on delete restrict,
  stock          integer not null default 0 check (stock >= 0),
  unique (product_id, size_option_id)
);

-- A variant's size must belong to its product's size group.
create or replace function public.check_variant_size_group()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from public.products p
    join public.size_options so on so.size_group_id = p.size_group_id
    where p.id = new.product_id and so.id = new.size_option_id
  ) then
    raise exception 'size_option_not_in_product_size_group';
  end if;
  return new;
end;
$$;

drop trigger if exists product_variants_check_group on public.product_variants;
create trigger product_variants_check_group
  before insert or update of product_id, size_option_id on public.product_variants
  for each row execute function public.check_variant_size_group();

-- Image files live in the `product-images` storage bucket; position 0 is the
-- main image.
create table if not exists public.product_images (
  id           uuid primary key default gen_random_uuid(),
  product_id   uuid not null references public.products (id) on delete cascade,
  storage_path text not null unique,
  position     integer not null default 0,
  width        integer check (width > 0),
  height       integer check (height > 0),
  created_at   timestamptz not null default now()
);
create index if not exists product_images_product_position on public.product_images (product_id, position);

create table if not exists public.delivery_zones (
  id         uuid primary key default gen_random_uuid(),
  name_fr    text,
  name_en    text,
  fee        integer not null check (fee >= 0),
  eta_fr     text,
  eta_en     text,
  position   integer not null default 0,
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  check (coalesce(name_fr, '') <> '' or coalesce(name_en, '') <> '')
);


-- -----------------------------------------------------------------------------
-- Orders
-- -----------------------------------------------------------------------------

create table if not exists public.orders (
  id                         uuid primary key default gen_random_uuid(),
  -- Shown to customers as "#1042" and used as the payment reference.
  order_number               bigint generated always as identity (start with 1001) unique,
  -- Secret link for the customer's order page. 244 random bits.
  access_token               text not null unique
                             default replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''),
  status                     text not null default 'awaiting_payment'
                             check (status in ('awaiting_payment', 'payment_claimed', 'paid',
                                               'shipped', 'delivered', 'cancelled')),
  locale                     text not null default 'fr' check (locale in ('fr', 'en')),

  customer_name              text not null check (char_length(customer_name) between 2 and 100),
  customer_phone             text not null check (customer_phone ~ '^6[0-9]{8}$'),
  customer_email             text check (customer_email is null
                                         or (char_length(customer_email) <= 254
                                             and customer_email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')),
  delivery_zone_id           uuid references public.delivery_zones (id) on delete set null,
  -- NULL: no zone chosen; the fee and time are agreed by phone/WhatsApp.
  delivery_zone_name         text,
  delivery_address           text not null check (char_length(delivery_address) between 3 and 500),
  note                       text check (char_length(note) <= 1000),

  subtotal                   integer not null check (subtotal >= 0),
  delivery_fee               integer not null check (delivery_fee >= 0),
  total                      integer not null,

  -- The customer ticked "I have checked the size guide ... cannot be returned
  -- or refunded". Required: an order cannot exist without it.
  returns_policy_accepted_at timestamptz not null,

  expires_at                 timestamptz not null,
  payment_claimed_at         timestamptz,
  paid_at                    timestamptz,
  shipped_at                 timestamptz,
  delivered_at               timestamptz,
  cancelled_at               timestamptz,
  cancel_reason              text check (cancel_reason in ('expired', 'admin')),

  created_at                 timestamptz not null default now(),
  updated_at                 timestamptz not null default now(),

  check (total = subtotal + delivery_fee)
);
-- Databases created before zones became optional.
alter table public.orders alter column delivery_zone_name drop not null;
create index if not exists orders_status_created on public.orders (status, created_at desc);
create index if not exists orders_awaiting_expiry on public.orders (expires_at) where status = 'awaiting_payment';

-- Snapshots of what was bought, so old orders still read correctly after a
-- product is renamed, repriced or deleted.
create table if not exists public.order_items (
  id              uuid primary key default gen_random_uuid(),
  order_id        uuid not null references public.orders (id) on delete cascade,
  product_id      uuid references public.products (id) on delete set null,
  variant_id      uuid references public.product_variants (id) on delete set null,
  product_name_fr text,
  product_name_en text,
  size_label_fr   text,
  size_label_en   text,
  unit_price      integer not null check (unit_price > 0),
  quantity        integer not null check (quantity between 1 and 20),
  line_total      integer generated always as (unit_price * quantity) stored
);
create index if not exists order_items_order on public.order_items (order_id);
-- The buyer's preferred colour, when the item offers colours.
alter table public.order_items add column if not exists color text check (char_length(color) <= 40);

-- Status rules, timestamps and restocking, in one place.
--   awaiting_payment -> payment_claimed | paid | cancelled
--   payment_claimed  -> awaiting_payment (money not found) | paid | cancelled
--   paid             -> shipped | cancelled
--   shipped          -> delivered
--   delivered, cancelled -> final
-- Cancelling puts the stock back.
create or replace function public.orders_status_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = old.status then
    return new;
  end if;

  if not (
       (old.status = 'awaiting_payment' and new.status in ('payment_claimed', 'paid', 'cancelled'))
    or (old.status = 'payment_claimed'  and new.status in ('awaiting_payment', 'paid', 'cancelled'))
    or (old.status = 'paid'             and new.status in ('shipped', 'cancelled'))
    or (old.status = 'shipped'          and new.status = 'delivered')
  ) then
    raise exception 'invalid_status_transition: % -> %', old.status, new.status;
  end if;

  case new.status
    when 'payment_claimed' then new.payment_claimed_at := now();
    when 'paid'            then new.paid_at            := now();
    when 'shipped'         then new.shipped_at         := now();
    when 'delivered'       then new.delivered_at       := now();
    when 'cancelled'       then
      new.cancelled_at  := now();
      new.cancel_reason := coalesce(new.cancel_reason, 'admin');
      update public.product_variants pv
      set stock = pv.stock + oi.quantity
      from (
        select variant_id, sum(quantity)::integer as quantity
        from public.order_items
        where order_id = new.id and variant_id is not null
        group by variant_id
      ) oi
      where pv.id = oi.variant_id;
    else null;
  end case;

  return new;
end;
$$;

drop trigger if exists orders_status on public.orders;
create trigger orders_status before update of status on public.orders
  for each row execute function public.orders_status_change();

drop trigger if exists orders_touch on public.orders;
create trigger orders_touch before update on public.orders
  for each row execute function public.touch_updated_at();


-- -----------------------------------------------------------------------------
-- create_order: the ONLY way an order is created.
--
-- Takes variant ids and quantities. Prices, names, sizes, delivery fee and the
-- total all come from the database. Locks the variants, checks stock, takes
-- the stock, and writes the order and its items in one transaction.
--
-- Errors (message starts with):
--   returns_policy_not_accepted, empty_cart, invalid_quantity,
--   invalid_delivery_zone, unavailable:<variant_id>, out_of_stock:<variant_id>
-- -----------------------------------------------------------------------------

create or replace function public.create_order(
  p_locale                  text,
  p_customer_name           text,
  p_customer_phone          text,
  p_customer_email          text,
  p_delivery_zone_id        uuid,
  p_delivery_address        text,
  p_note                    text,
  p_items                   jsonb,  -- [{"variant_id": "<uuid>", "quantity": 2, "color": "Rose"}, ...]
  p_returns_policy_accepted boolean
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_settings public.store_settings;
  v_zone     public.delivery_zones;
  v_bad      record;
  v_subtotal integer;
  v_fee      integer;
  v_order    public.orders;
begin
  if p_returns_policy_accepted is not true then
    raise exception 'returns_policy_not_accepted';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 50 then
    raise exception 'empty_cart';
  end if;

  -- Normalised cart: one row per variant and colour, duplicates merged.
  drop table if exists _cart;
  create temporary table _cart on commit drop as
    select (e ->> 'variant_id')::uuid as variant_id,
           nullif(btrim(e ->> 'color'), '') as color,
           sum((e ->> 'quantity')::integer)::integer as quantity
    from jsonb_array_elements(p_items) e
    group by 1, 2;

  if exists (select 1 from _cart where quantity is null or quantity < 1 or quantity > 20) then
    raise exception 'invalid_quantity';
  end if;

  -- Stock is per size, whatever the colour: what each variant needs in all.
  drop table if exists _need;
  create temporary table _need on commit drop as
    select variant_id, sum(quantity)::integer as quantity from _cart group by 1;

  -- A zone is optional: without one the fee is 0 here and the shop agrees
  -- the delivery fee and time with the customer by phone or WhatsApp.
  -- A zone that is given must exist and be active.
  if p_delivery_zone_id is not null then
    select * into v_zone
    from public.delivery_zones
    where id = p_delivery_zone_id and is_active;
    if not found then
      raise exception 'invalid_delivery_zone';
    end if;
  end if;

  select * into v_settings from public.store_settings where id;

  -- Lock the rows we are about to take stock from (in id order: no deadlocks).
  perform 1
  from public.product_variants
  where id in (select variant_id from _need)
  order by id
  for update;

  -- Anything missing, hidden, or short of stock?
  select c.variant_id, pv.id as found_id, p.is_active, pv.stock, c.quantity
  into v_bad
  from _need c
  left join public.product_variants pv on pv.id = c.variant_id
  left join public.products p on p.id = pv.product_id
  where pv.id is null or not p.is_active or pv.stock < c.quantity
  order by c.variant_id
  limit 1;

  if found then
    if v_bad.found_id is null or not v_bad.is_active then
      raise exception 'unavailable:%', v_bad.variant_id;
    end if;
    raise exception 'out_of_stock:%', v_bad.variant_id;
  end if;

  -- A colour must be one the item offers; an item with colours needs one.
  select c.variant_id into v_bad
  from _cart c
  join public.product_variants pv on pv.id = c.variant_id
  join public.products p on p.id = pv.product_id
  where (c.color is null and cardinality(p.colors) > 0)
     or (c.color is not null and not (c.color = any (p.colors)))
  limit 1;
  if found then
    raise exception 'invalid_color:%', v_bad.variant_id;
  end if;

  select sum(p.price * c.quantity)::integer
  into v_subtotal
  from _cart c
  join public.product_variants pv on pv.id = c.variant_id
  join public.products p on p.id = pv.product_id;

  v_fee := coalesce(v_zone.fee, 0);
  if v_settings.free_delivery_threshold is not null
     and v_subtotal >= v_settings.free_delivery_threshold then
    v_fee := 0;
  end if;

  insert into public.orders (
    locale, customer_name, customer_phone, customer_email,
    delivery_zone_id, delivery_zone_name, delivery_address, note,
    subtotal, delivery_fee, total,
    returns_policy_accepted_at, expires_at
  ) values (
    case when p_locale = 'en' then 'en' else 'fr' end,
    btrim(p_customer_name),
    btrim(p_customer_phone),
    nullif(btrim(p_customer_email), ''),
    v_zone.id,
    coalesce(nullif(v_zone.name_fr, ''), v_zone.name_en),  -- NULL without a zone
    btrim(p_delivery_address),
    nullif(btrim(p_note), ''),
    v_subtotal, v_fee, v_subtotal + v_fee,
    now(),
    now() + make_interval(mins => coalesce(v_settings.order_expiry_minutes, 1440))
  )
  returning * into v_order;

  insert into public.order_items (
    order_id, product_id, variant_id,
    product_name_fr, product_name_en, size_label_fr, size_label_en, color,
    unit_price, quantity
  )
  select v_order.id, p.id, pv.id,
         p.name_fr, p.name_en, so.label_fr, so.label_en, c.color,
         p.price, c.quantity
  from _cart c
  join public.product_variants pv on pv.id = c.variant_id
  join public.products p on p.id = pv.product_id
  join public.size_options so on so.id = pv.size_option_id;

  update public.product_variants pv
  set stock = pv.stock - c.quantity
  from _need c
  where pv.id = c.variant_id;

  return jsonb_build_object(
    'id', v_order.id,
    'order_number', v_order.order_number,
    'access_token', v_order.access_token,
    'total', v_order.total
  );
end;
$$;

-- Cancels orders still awaiting payment past their expiry. Stock goes back.
-- Run every 5 minutes by Supabase Cron (see supabase/cron.sql).
create or replace function public.expire_unpaid_orders()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  update public.orders
  set status = 'cancelled', cancel_reason = 'expired'
  where status = 'awaiting_payment' and expires_at < now();
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;


-- -----------------------------------------------------------------------------
-- Admin helpers. SECURITY INVOKER: they run as the signed-in user, so the RLS
-- policies above still decide what they may touch (admins only).
-- -----------------------------------------------------------------------------

-- save_product: creates or updates a product with its sizes/stock and photos
-- in ONE transaction, so a dropped connection never leaves half a product.
--
-- p = {
--   id, slug (new products only; made unique here), name_fr, name_en,
--   description_fr/en, fabric_fr/en, care_fr/en, category_id, size_group_id,
--   price, badge, audience, is_active,     (size group, price, names optional)
--   stock:  [{ size_option_id, stock, original }],  -- one per size in group
--   images: [{ storage_path, width, height }]        -- in display order
-- }
--
-- Stock is applied as a change from `original` (what the form loaded), so a
-- sale that happens while the owner is editing is not overwritten.
-- Returns { id, slug, removed_paths } - removed_paths are photo files the
-- caller should delete from storage.
create or replace function public.save_product(p jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id      uuid := (p ->> 'id')::uuid;
  v_base    text;
  v_slug    text;
  v_n       integer := 1;
  v_prefix  text;
  v_removed text[];
  v_current text;
begin
  if not public.is_admin() then
    raise exception 'not_admin';
  end if;
  if v_id is null then
    raise exception 'missing_id';
  end if;

  select slug into v_current from public.products where id = v_id;
  if found then
    -- A product saved without a name got a placeholder address ("produit-3").
    -- Give it a real one the first time it is named.
    if v_current ~ '^produit(-[0-9]+)?$' and coalesce(p ->> 'slug', 'produit') <> 'produit' then
      v_base := p ->> 'slug';
      v_slug := v_base;
      while exists (select 1 from public.products where slug = v_slug and id <> v_id) loop
        v_n := v_n + 1;
        v_slug := v_base || '-' || v_n;
      end loop;
    else
      v_slug := v_current;
    end if;

    update public.products set
      slug           = v_slug,
      name_fr        = nullif(btrim(p ->> 'name_fr'), ''),
      name_en        = nullif(btrim(p ->> 'name_en'), ''),
      description_fr = nullif(btrim(p ->> 'description_fr'), ''),
      description_en = nullif(btrim(p ->> 'description_en'), ''),
      fabric_fr      = nullif(btrim(p ->> 'fabric_fr'), ''),
      fabric_en      = nullif(btrim(p ->> 'fabric_en'), ''),
      care_fr        = nullif(btrim(p ->> 'care_fr'), ''),
      care_en        = nullif(btrim(p ->> 'care_en'), ''),
      category_id    = nullif(p ->> 'category_id', '')::uuid,
      size_group_id  = nullif(p ->> 'size_group_id', '')::uuid,
      price          = nullif(p ->> 'price', '')::integer,
      badge          = nullif(p ->> 'badge', ''),
      audience       = nullif(p ->> 'audience', ''),
      is_active      = coalesce((p ->> 'is_active')::boolean, false)
    where id = v_id;
  else
    v_base := coalesce(nullif(p ->> 'slug', ''), 'produit');
    v_slug := v_base;
    while exists (select 1 from public.products where slug = v_slug) loop
      v_n := v_n + 1;
      v_slug := v_base || '-' || v_n;
    end loop;

    insert into public.products (
      id, slug, name_fr, name_en, description_fr, description_en,
      fabric_fr, fabric_en, care_fr, care_en,
      category_id, size_group_id, price, badge, audience, is_active
    ) values (
      v_id, v_slug,
      nullif(btrim(p ->> 'name_fr'), ''), nullif(btrim(p ->> 'name_en'), ''),
      nullif(btrim(p ->> 'description_fr'), ''), nullif(btrim(p ->> 'description_en'), ''),
      nullif(btrim(p ->> 'fabric_fr'), ''), nullif(btrim(p ->> 'fabric_en'), ''),
      nullif(btrim(p ->> 'care_fr'), ''), nullif(btrim(p ->> 'care_en'), ''),
      nullif(p ->> 'category_id', '')::uuid,
      nullif(p ->> 'size_group_id', '')::uuid,
      nullif(p ->> 'price', '')::integer,
      nullif(p ->> 'badge', ''),
      nullif(p ->> 'audience', ''),
      coalesce((p ->> 'is_active')::boolean, false)
    );
  end if;

  -- Sizes: drop the ones no longer offered (e.g. size group changed) ...
  delete from public.product_variants pv
  where pv.product_id = v_id
    and not exists (
      select 1 from jsonb_array_elements(coalesce(p -> 'stock', '[]'::jsonb)) e
      where (e ->> 'size_option_id')::uuid = pv.size_option_id
    );

  -- ... then add new sizes and apply stock changes to existing ones.
  insert into public.product_variants (product_id, size_option_id, stock)
  select v_id, (e ->> 'size_option_id')::uuid, (e ->> 'stock')::integer
  from jsonb_array_elements(coalesce(p -> 'stock', '[]'::jsonb)) e
  on conflict (product_id, size_option_id) do update
    set stock = greatest(
      0,
      public.product_variants.stock
        + excluded.stock
        - coalesce(
            (select (e2 ->> 'original')::integer
             from jsonb_array_elements(coalesce(p -> 'stock', '[]'::jsonb)) e2
             where (e2 ->> 'size_option_id')::uuid = excluded.size_option_id),
            public.product_variants.stock)
    );

  -- Photos must live in this product's own folder.
  v_prefix := 'products/' || v_id::text || '/';
  if exists (
    select 1 from jsonb_array_elements(coalesce(p -> 'images', '[]'::jsonb)) e
    where left(e ->> 'storage_path', length(v_prefix)) <> v_prefix
       or (e ->> 'storage_path') !~ '^products/[0-9a-f-]{36}/[A-Za-z0-9_-]+\.(webp|jpg)$'
  ) then
    raise exception 'invalid_image_path';
  end if;

  with removed as (
    delete from public.product_images pi
    where pi.product_id = v_id
      and not exists (
        select 1 from jsonb_array_elements(coalesce(p -> 'images', '[]'::jsonb)) e
        where e ->> 'storage_path' = pi.storage_path
      )
    returning pi.storage_path
  )
  select coalesce(array_agg(storage_path), '{}') into v_removed from removed;

  insert into public.product_images (product_id, storage_path, position, width, height)
  select v_id, e ->> 'storage_path', (t.ord - 1)::integer,
         nullif(e ->> 'width', '')::integer, nullif(e ->> 'height', '')::integer
  from jsonb_array_elements(coalesce(p -> 'images', '[]'::jsonb)) with ordinality as t(e, ord)
  on conflict (storage_path) do update set position = excluded.position;

  return jsonb_build_object(
    'id', v_id,
    'slug', (select slug from public.products where id = v_id),
    'removed_paths', to_jsonb(v_removed)
  );
end;
$$;

-- set_positions: saves a new order after the owner taps up/down.
-- p_ids is the full list in the new order.
create or replace function public.set_positions(p_table text, p_ids uuid[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'not_admin';
  end if;
  if p_table not in ('categories', 'size_groups', 'size_options', 'delivery_zones') then
    raise exception 'invalid_table';
  end if;
  execute format(
    'update public.%I t set position = x.ord - 1
     from unnest($1) with ordinality as x(id, ord)
     where t.id = x.id',
    p_table
  ) using p_ids;
end;
$$;


-- -----------------------------------------------------------------------------
-- Permissions
-- -----------------------------------------------------------------------------

grant usage on schema public to anon, authenticated, service_role;

-- Catalogue: anyone may read (RLS hides inactive rows); signed-in users may
-- write, but RLS below only lets admins through.
grant select on public.categories, public.size_groups, public.size_options,
                public.products, public.product_variants, public.product_images,
                public.delivery_zones, public.store_settings
  to anon, authenticated;
grant insert, update, delete on public.categories, public.size_groups, public.size_options,
                public.products, public.product_variants, public.product_images,
                public.delivery_zones
  to authenticated;
grant update on public.store_settings to authenticated;
grant select on public.admins to authenticated;

-- Orders: server (service role) only.
revoke all on public.orders, public.order_items from anon, authenticated;

grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

revoke execute on function public.create_order(text, text, text, text, uuid, text, text, jsonb, boolean)
  from public, anon, authenticated;
revoke execute on function public.expire_unpaid_orders() from public, anon, authenticated;
grant execute on function public.create_order(text, text, text, text, uuid, text, text, jsonb, boolean)
  to service_role;
grant execute on function public.expire_unpaid_orders() to service_role;
grant execute on function public.is_admin() to anon, authenticated, service_role;
revoke execute on function public.save_product(jsonb) from public, anon;
revoke execute on function public.set_positions(text, uuid[]) from public, anon;
grant execute on function public.save_product(jsonb) to authenticated, service_role;
grant execute on function public.set_positions(text, uuid[]) to authenticated, service_role;


-- -----------------------------------------------------------------------------
-- Row Level Security
-- -----------------------------------------------------------------------------

alter table public.admins           enable row level security;
alter table public.store_settings   enable row level security;
alter table public.categories       enable row level security;
alter table public.size_groups      enable row level security;
alter table public.size_options     enable row level security;
alter table public.products         enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_images   enable row level security;
alter table public.delivery_zones   enable row level security;
alter table public.orders           enable row level security;  -- no policies, on purpose
alter table public.order_items      enable row level security;  -- no policies, on purpose

-- admins: you can see whether you yourself are an admin. Nothing else.
drop policy if exists "Read own admin row" on public.admins;
create policy "Read own admin row" on public.admins
  for select to authenticated using (user_id = (select auth.uid()));

-- store_settings
drop policy if exists "Anyone reads settings" on public.store_settings;
create policy "Anyone reads settings" on public.store_settings
  for select to anon, authenticated using (true);
drop policy if exists "Admins update settings" on public.store_settings;
create policy "Admins update settings" on public.store_settings
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- categories
drop policy if exists "Read active categories" on public.categories;
create policy "Read active categories" on public.categories
  for select to anon, authenticated using (is_active or (select public.is_admin()));
drop policy if exists "Admins manage categories" on public.categories;
create policy "Admins manage categories" on public.categories
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- size_groups
drop policy if exists "Read size groups" on public.size_groups;
create policy "Read size groups" on public.size_groups
  for select to anon, authenticated using (true);
drop policy if exists "Admins manage size groups" on public.size_groups;
create policy "Admins manage size groups" on public.size_groups
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- size_options
drop policy if exists "Read size options" on public.size_options;
create policy "Read size options" on public.size_options
  for select to anon, authenticated using (true);
drop policy if exists "Admins manage size options" on public.size_options;
create policy "Admins manage size options" on public.size_options
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- products
drop policy if exists "Read active products" on public.products;
create policy "Read active products" on public.products
  for select to anon, authenticated using (is_active or (select public.is_admin()));
drop policy if exists "Admins manage products" on public.products;
create policy "Admins manage products" on public.products
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- product_variants / product_images: visible when their product is visible
-- (the products policy applies inside the subquery).
drop policy if exists "Read variants of visible products" on public.product_variants;
create policy "Read variants of visible products" on public.product_variants
  for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id));
drop policy if exists "Admins manage variants" on public.product_variants;
create policy "Admins manage variants" on public.product_variants
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "Read images of visible products" on public.product_images;
create policy "Read images of visible products" on public.product_images
  for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id));
drop policy if exists "Admins manage images" on public.product_images;
create policy "Admins manage images" on public.product_images
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- delivery_zones
drop policy if exists "Read active delivery zones" on public.delivery_zones;
create policy "Read active delivery zones" on public.delivery_zones
  for select to anon, authenticated using (is_active or (select public.is_admin()));
drop policy if exists "Admins manage delivery zones" on public.delivery_zones;
create policy "Admins manage delivery zones" on public.delivery_zones
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));


-- -----------------------------------------------------------------------------
-- Storage: product photos
-- Public to read (they are on the shop). Only admins can upload or delete.
-- Photos are compressed in the browser before upload; 2 MB is a safety cap.
-- -----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 2097152,
        array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Admins read product images" on storage.objects;
create policy "Admins read product images" on storage.objects
  for select to authenticated
  using (bucket_id = 'product-images' and (select public.is_admin()));
drop policy if exists "Admins upload product images" on storage.objects;
create policy "Admins upload product images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-images' and (select public.is_admin()));
drop policy if exists "Admins update product images" on storage.objects;
create policy "Admins update product images" on storage.objects
  for update to authenticated
  using (bucket_id = 'product-images' and (select public.is_admin()))
  with check (bucket_id = 'product-images' and (select public.is_admin()));
drop policy if exists "Admins delete product images" on storage.objects;
create policy "Admins delete product images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'product-images' and (select public.is_admin()));
