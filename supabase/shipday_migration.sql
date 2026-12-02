-- ============================================================================
-- Ghost Couriers — Non-Breaking Shipday Columns Migration
-- Run in Supabase SQL Editor: https://supabase.com/dashboard/project/_/sql
-- ============================================================================

alter table public.orders
  add column if not exists shipday_order_id text,
  add column if not exists tracking_link text,
  add column if not exists shipday_status text,
  add column if not exists shipday_driver_name text,
  add column if not exists shipday_driver_phone text,
  add column if not exists expected_delivery_time text;

create index if not exists idx_orders_shipday_order_id
  on public.orders (shipday_order_id);
