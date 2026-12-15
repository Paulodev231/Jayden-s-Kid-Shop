\set ON_ERROR_STOP 0
\pset footer off
-- fixtures (as postgres)
insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000000a','owner@x'), ('00000000-0000-0000-0000-00000000000b','rando@x');
insert into public.admins (user_id) values ('00000000-0000-0000-0000-00000000000a');
insert into size_groups (id, name_fr) values ('10000000-0000-0000-0000-000000000001','Enfants'), ('10000000-0000-0000-0000-000000000002','Autre');
insert into size_options (id, size_group_id, label_fr, position) values
 ('20000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000001','3-4 ans',0),
 ('20000000-0000-0000-0000-000000000010','10000000-0000-0000-0000-000000000001','10-11 ans',1),
 ('20000000-0000-0000-0000-000000000099','10000000-0000-0000-0000-000000000002','XL',0);
insert into products (id, slug, name_fr, size_group_id, price, is_active) values
 ('30000000-0000-0000-0000-000000000001','robe-rose','Robe rose','10000000-0000-0000-0000-000000000001',15000,true),
 ('30000000-0000-0000-0000-000000000002','brouillon','Brouillon','10000000-0000-0000-0000-000000000001',5000,false);
insert into product_variants (id, product_id, size_option_id, stock) values
 ('40000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000003',2),
 ('40000000-0000-0000-0000-000000000002','30000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000010',0),
 ('40000000-0000-0000-0000-000000000003','30000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000003',5);
insert into delivery_zones (id, name_fr, fee) values ('50000000-0000-0000-0000-000000000001','Yaoundé centre',1000);

\echo '--- T1 wrong size group for variant (expect error)'
insert into product_variants (product_id, size_option_id) values ('30000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000099');

set role service_role;
\echo '--- T2 order: 1 robe + same variant again (merged to 2). Total must be 2x15000+1000 = 31000'
select public.create_order('fr','Awa Ngono','671250447',null,'50000000-0000-0000-0000-000000000001','Rue 1, Jouvence',null,
 '[{"variant_id":"40000000-0000-0000-0000-000000000001","quantity":1},{"variant_id":"40000000-0000-0000-0000-000000000001","quantity":1,"price":1}]', true) ->> 'total' as total;
select stock as stock_after_should_be_0 from product_variants where id='40000000-0000-0000-0000-000000000001';
select order_number, status, subtotal, delivery_fee, total, length(access_token) tok_len, expires_at > now() + interval '23 hours' as expires_24h from orders;
select product_name_fr, size_label_fr, unit_price, quantity, line_total from order_items;
\echo '--- T3 out of stock (expect out_of_stock)'
select public.create_order('fr','Awa','671250447',null,'50000000-0000-0000-0000-000000000001','Rue 1',null,'[{"variant_id":"40000000-0000-0000-0000-000000000001","quantity":1}]',true);
\echo '--- T4 hidden product (expect unavailable)'
select public.create_order('fr','Awa','671250447',null,'50000000-0000-0000-0000-000000000001','Rue 1',null,'[{"variant_id":"40000000-0000-0000-0000-000000000003","quantity":1}]',true);
\echo '--- T5 policy not ticked (expect returns_policy_not_accepted)'
select public.create_order('fr','Awa','671250447',null,'50000000-0000-0000-0000-000000000001','Rue 1',null,'[{"variant_id":"40000000-0000-0000-0000-000000000003","quantity":1}]',false);
\echo '--- T6 bad phone (expect check violation)'
reset role; update product_variants set stock = 5 where id='40000000-0000-0000-0000-000000000001'; set role service_role;
select public.create_order('fr','Awa','571250447',null,'50000000-0000-0000-0000-000000000001','Rue 1',null,'[{"variant_id":"40000000-0000-0000-0000-000000000001","quantity":1}]',true);
\echo '--- T7 quantity 0 and 21 (expect invalid_quantity x2)'
select public.create_order('fr','Awa','671250447',null,'50000000-0000-0000-0000-000000000001','Rue 1',null,'[{"variant_id":"40000000-0000-0000-0000-000000000001","quantity":0}]',true);
select public.create_order('fr','Awa','671250447',null,'50000000-0000-0000-0000-000000000001','Rue 1',null,'[{"variant_id":"40000000-0000-0000-0000-000000000001","quantity":21}]',true);
\echo '--- T8 free delivery threshold 10000: fee must be 0, total 15000'
reset role; update store_settings set free_delivery_threshold = 10000; set role service_role;
select public.create_order('en','Awa','671250447','awa@example.com','50000000-0000-0000-0000-000000000001','Rue 1','Merci','[{"variant_id":"40000000-0000-0000-0000-000000000001","quantity":1}]',true) ->> 'total' as total_free_delivery;
reset role;

\echo '--- T9 anon: orders / order_items / create_order all denied'
set role anon;
select count(*) from public.orders;
select count(*) from public.order_items;
select public.create_order('fr','Awa','671250447',null,'50000000-0000-0000-0000-000000000001','Rue 1',null,'[]',true);
\echo '--- T10 anon sees only active products (expect 1: robe-rose), variants of active only (expect 2), settings readable'
select slug from products;
select count(*) as variants_visible from product_variants;
select address, city, contact_phones from store_settings;
\echo '--- T11 anon cannot write products (expect permission denied)'
insert into products (slug, name_fr, size_group_id, price) values ('x','x','10000000-0000-0000-0000-000000000001',1);
reset role;

\echo '--- T12 signed-in NON-admin: cannot write, cannot see orders, is_admin false'
set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select public.is_admin() as rando_is_admin;
insert into products (slug, name_fr, size_group_id, price) values ('x','x','10000000-0000-0000-0000-000000000001',1);
select count(*) from public.orders;
select count(*) as admins_rows_visible from public.admins;
insert into storage.objects (bucket_id, name) values ('product-images','hack.webp');
reset role;
\echo '--- T13 ADMIN: can write catalogue + storage, sees drafts, still cannot read orders directly'
set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
select public.is_admin() as owner_is_admin;
insert into categories (slug, name_fr) values ('robes','Robes') returning slug;
select count(*) as products_admin_sees from products;
update store_settings set mtn_momo_number = '671250447', mtn_payee_name = 'Test' returning mtn_momo_number;
insert into storage.objects (bucket_id, name) values ('product-images','p/1.webp') returning name;
select count(*) from public.orders;
reset role; reset request.jwt.claim.sub;

\echo '--- T14 status transitions'
update orders set status='payment_claimed' where order_number=1001 returning status, payment_claimed_at is not null as stamped;
update orders set status='delivered' where order_number=1001;
update orders set status='paid' where order_number=1001 returning status, paid_at is not null as stamped;
\echo '--- T15 expiry: order 1003 made old (1002 was used up by the failed T6) -> cancelled (expired), stock returned'
select stock as stock_before from product_variants where id='40000000-0000-0000-0000-000000000001';
update orders set expires_at = now() - interval '1 minute' where order_number in (1001, 1003);
set role service_role; select public.expire_unpaid_orders() as expired_count; reset role;
select order_number, status, cancel_reason, cancelled_at is not null as stamped from orders order by 1;
select stock as stock_after_restock from product_variants where id='40000000-0000-0000-0000-000000000001';
\echo '--- T16 cancelled is final'
update orders set status='awaiting_payment' where order_number=1003;
