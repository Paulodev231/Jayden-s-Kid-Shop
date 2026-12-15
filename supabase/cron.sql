-- =============================================================================
-- Automatic cancellation of unpaid orders.
--
-- HOW TO RUN: after schema.sql. Supabase dashboard -> SQL Editor -> New query
-- -> paste -> Run. Safe to run more than once.
--
-- Every 5 minutes, orders still "awaiting payment" after
-- store_settings.order_expiry_minutes are cancelled and their stock released.
-- Orders where the customer pressed "I have sent the payment" are NOT touched:
-- the owner checks those by hand.
-- =============================================================================

create extension if not exists pg_cron;

-- Scheduling under an existing name updates that job instead of adding a copy.
select cron.schedule(
  'expire-unpaid-orders',
  '*/5 * * * *',
  $$ select public.expire_unpaid_orders(); $$
);
