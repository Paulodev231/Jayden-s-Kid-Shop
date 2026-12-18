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
\echo '--- T8b no delivery zone: fee 0, zone name NULL (expect total 15000, zone_null t)'
select public.create_order('fr','Awa','671250447',null,null,'Bastos, près de la pharmacie',null,'[{"variant_id":"40000000-0000-0000-0000-000000000001","quantity":1}]',true) ->> 'total' as total_no_zone;
select delivery_fee, delivery_zone_name is null as zone_null from orders order by order_number desc limit 1;
\echo '--- T8c unknown zone id (expect invalid_delivery_zone)'
select public.create_order('fr','Awa','671250447',null,'50000000-0000-0000-0000-0000000000ff','Rue 1',null,'[{"variant_id":"40000000-0000-0000-0000-000000000001","quantity":1}]',true);
reset role;

\echo '--- T9 anon: orders / order_items / create_order all denied'
set role anon;
select count(*) from public.orders;
select count(*) from public.order_items;
select public.create_order('fr','Awa','671250447',null,'50000000-0000-0000-0000-000000000001','Rue 1',null,'[]',true);
\echo '--- T10 anon sees only active products (expect 1: robe-rose), variants of active only (expect 2), settings readable'
select slug from products;
select count(*) as variants_visible from product_variants;
select address, city, contact_phones, whatsapp_number from store_settings;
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

-- ============================================================================
-- Admin helpers
-- ============================================================================
\echo '--- T17 save_product as NON-admin (expect not_admin)'
set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select public.save_product('{"id":"30000000-0000-0000-0000-0000000000a1","slug":"x","name_fr":"x","size_group_id":"10000000-0000-0000-0000-000000000001","price":1000}');
reset role;

set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
\echo '--- T18 create product with slug clash (robe-rose exists -> robe-rose-2), 2 sizes, 2 photos'
select public.save_product('{
  "id":"30000000-0000-0000-0000-0000000000a1","slug":"robe-rose","name_fr":"Robe rose bis","name_en":"Pink dress","size_group_id":"10000000-0000-0000-0000-000000000001","price":12500,"is_active":true,"badge":"new",
  "stock":[{"size_option_id":"20000000-0000-0000-0000-000000000003","stock":4},{"size_option_id":"20000000-0000-0000-0000-000000000010","stock":0}],
  "images":[{"storage_path":"products/30000000-0000-0000-0000-0000000000a1/a.webp","width":1200,"height":1600},{"storage_path":"products/30000000-0000-0000-0000-0000000000a1/b.webp","width":1200,"height":1600}]
}') ->> 'slug' as new_slug;
select so.label_fr, pv.stock from product_variants pv join size_options so on so.id = pv.size_option_id where product_id='30000000-0000-0000-0000-0000000000a1' order by so.position;
select storage_path, position from product_images where product_id='30000000-0000-0000-0000-0000000000a1' order by position;
reset role;

\echo '--- T19 a customer buys 1 while the form is open (stock 4 -> 3)'
update product_variants set stock = 3 where product_id='30000000-0000-0000-0000-0000000000a1' and size_option_id='20000000-0000-0000-0000-000000000003';

set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
\echo '--- T20 owner saves: stock 4 -> 6 (+2) based on original 4; photo b removed, c added, order c,a. Expect 3+2 = 5, removed b'
select public.save_product('{
  "id":"30000000-0000-0000-0000-0000000000a1","name_fr":"Robe rose bis","size_group_id":"10000000-0000-0000-0000-000000000001","price":13000,"is_active":true,
  "stock":[{"size_option_id":"20000000-0000-0000-0000-000000000003","stock":6,"original":4},{"size_option_id":"20000000-0000-0000-0000-000000000010","stock":2,"original":0}],
  "images":[{"storage_path":"products/30000000-0000-0000-0000-0000000000a1/c.webp"},{"storage_path":"products/30000000-0000-0000-0000-0000000000a1/a.webp"}]
}') -> 'removed_paths' as removed;
select so.label_fr, pv.stock from product_variants pv join size_options so on so.id = pv.size_option_id where product_id='30000000-0000-0000-0000-0000000000a1' order by so.position;
select storage_path, position from product_images where product_id='30000000-0000-0000-0000-0000000000a1' order by position;
select slug, price, badge from products where id='30000000-0000-0000-0000-0000000000a1';

\echo '--- T21 photo path in ANOTHER product folder (expect invalid_image_path)'
select public.save_product('{"id":"30000000-0000-0000-0000-0000000000a1","name_fr":"x","size_group_id":"10000000-0000-0000-0000-000000000001","price":1000,
  "images":[{"storage_path":"products/30000000-0000-0000-0000-000000000001/stolen.webp"}]}');
\echo '--- T22 size from a different group (expect size_option_not_in_product_size_group)'
select public.save_product('{"id":"30000000-0000-0000-0000-0000000000a1","name_fr":"x","size_group_id":"10000000-0000-0000-0000-000000000001","price":1000,
  "stock":[{"size_option_id":"20000000-0000-0000-0000-000000000099","stock":1}]}');
\echo '--- T22b quick add: photo only, no name/price/sizes, hidden (expect slug produit, price null)'
select public.save_product('{"id":"30000000-0000-0000-0000-0000000000b1","slug":"produit",
  "images":[{"storage_path":"products/30000000-0000-0000-0000-0000000000b1/q.webp"}]}') ->> 'slug' as quick_slug;
select price is null as price_null, size_group_id is null as group_null, is_active from products where id='30000000-0000-0000-0000-0000000000b1';
\echo '--- T22c show it before it has a price (expect products_ready_to_show violation)'
select public.save_product('{"id":"30000000-0000-0000-0000-0000000000b1","slug":"produit","is_active":true,
  "images":[{"storage_path":"products/30000000-0000-0000-0000-0000000000b1/q.webp"}]}');
\echo '--- T22d name it later: slug becomes robe-jaune, audience girls (expect robe-jaune | girls)'
select public.save_product('{"id":"30000000-0000-0000-0000-0000000000b1","slug":"robe-jaune","name_fr":"Robe jaune","price":9000,
  "size_group_id":"10000000-0000-0000-0000-000000000001","audience":"girls","is_active":true,
  "images":[{"storage_path":"products/30000000-0000-0000-0000-0000000000b1/q.webp"}]}') ->> 'slug' as named_slug;
select slug, audience, price, is_active from products where id='30000000-0000-0000-0000-0000000000b1';
\echo '--- T22e renaming a named product keeps its address (expect robe-jaune)'
select public.save_product('{"id":"30000000-0000-0000-0000-0000000000b1","slug":"robe-verte","name_fr":"Robe verte","price":9000,
  "size_group_id":"10000000-0000-0000-0000-000000000001","is_active":true,
  "images":[{"storage_path":"products/30000000-0000-0000-0000-0000000000b1/q.webp"}]}') ->> 'slug' as kept_slug;
\echo '--- T22f bad audience (expect check violation)'
select public.save_product('{"id":"30000000-0000-0000-0000-0000000000b1","name_fr":"x","audience":"adults"}');
update products set is_active=false where id='30000000-0000-0000-0000-0000000000b1';
\echo '--- T23 set_positions: reverse size options (expect 10-11 ans first)'
select public.set_positions('size_options', array['20000000-0000-0000-0000-000000000010','20000000-0000-0000-0000-000000000003']::uuid[]);
select label_fr, position from size_options where size_group_id='10000000-0000-0000-0000-000000000001' order by position;
\echo '--- T24 set_positions on orders (expect invalid_table)'
select public.set_positions('orders', array[]::uuid[]);
reset role;
\echo '--- T25 anon cannot call save_product (expect permission denied)'
set role anon;
select public.save_product('{}');
reset role;
\echo '--- T30 colours: setup (robe-rose comes in Rose and Bleu, 4 of 3-4 ans)'
update products set colors = '{Rose,Bleu}' where id='30000000-0000-0000-0000-000000000001';
update product_variants set stock = 4 where id='40000000-0000-0000-0000-000000000001';
set role service_role;
\echo '--- T31 no colour on an item with colours (expect invalid_color)'
select public.create_order('fr','Awa','671250447',null,null,'Rue 1',null,'[{"variant_id":"40000000-0000-0000-0000-000000000001","quantity":1}]',true);
\echo '--- T32 colour it does not offer (expect invalid_color)'
select public.create_order('fr','Awa','671250447',null,null,'Rue 1',null,'[{"variant_id":"40000000-0000-0000-0000-000000000001","quantity":1,"color":"Vert"}]',true);
\echo '--- T33 2 Rose + 2 Bleu of the same size: two lines, stock 4 -> 0'
select public.create_order('fr','Awa','671250448',null,null,'Rue 1',null,'[{"variant_id":"40000000-0000-0000-0000-000000000001","quantity":2,"color":"Rose"},{"variant_id":"40000000-0000-0000-0000-000000000001","quantity":2,"color":" Bleu "}]',true) ->> 'total' as total_60000;
reset role;
select color, quantity from order_items where color is not null order by color;
select stock as stock_should_be_0 from product_variants where id='40000000-0000-0000-0000-000000000001';
\echo '--- T34 1 Rose + 1 Bleu with only 1 left (expect out_of_stock: colours share the size stock)'
update product_variants set stock = 1 where id='40000000-0000-0000-0000-000000000001';
set role service_role;
select public.create_order('fr','Awa','671250449',null,null,'Rue 1',null,'[{"variant_id":"40000000-0000-0000-0000-000000000001","quantity":1,"color":"Rose"},{"variant_id":"40000000-0000-0000-0000-000000000001","quantity":1,"color":"Bleu"}]',true);
reset role;
\echo '--- T35 more than 12 colours (expect check violation)'
update products set colors = array_fill('x'::text, array[13]) where id='30000000-0000-0000-0000-000000000001';
