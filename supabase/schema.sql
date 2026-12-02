-- ============================================================================
-- Ghost Couriers Admin Dashboard — Supabase PostgreSQL Schema
-- Run this in your Supabase SQL Editor (Dashboard -> SQL Editor -> New Query)
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Delivery Zones & Rate Cards
create table if not exists public.zones (
  id text primary key,
  name text not null,
  neighborhoods text not null,
  base_fee numeric(10, 2) not null default 5.50,
  per_mile_rate numeric(10, 2) not null default 1.75,
  surge_multiplier numeric(4, 2) not null default 1.00,
  active_couriers integer not null default 0,
  status text not null default 'Active' check (status in ('Active', 'Paused', 'Peak')),
  created_at timestamptz not null default now()
);

-- 2. Restaurant & Local Business Partners
create table if not exists public.partners (
  id text primary key,
  name text not null,
  category text not null,
  address text not null,
  zone_id text references public.zones(id) on delete set null,
  contact_name text not null,
  phone text not null,
  email text not null,
  commission_rate numeric(5, 2) not null default 18.00,
  orders_count integer not null default 0,
  monthly_volume numeric(12, 2) not null default 0,
  status text not null default 'Active' check (status in ('Active', 'Paused', 'Onboarding')),
  created_at timestamptz not null default now()
);

-- 3. Couriers (Fleet Riders & Drivers)
create table if not exists public.couriers (
  id text primary key,
  full_name text not null,
  email text not null unique,
  phone text not null,
  vehicle_type text not null check (vehicle_type in ('E-Bike', 'Cargo Bike', 'Car', 'Scooter')),
  assigned_zone text not null,
  shift text not null default 'AM' check (shift in ('AM', 'PM', 'ALL')),
  rating numeric(3, 2) not null default 4.90,
  completed_deliveries integer not null default 0,
  active_orders integer not null default 0,
  status text not null default 'Active' check (status in ('Active', 'On Delivery', 'Offline', 'Suspended')),
  created_at timestamptz not null default now()
);

-- 4. Customers
create table if not exists public.customers (
  id text primary key,
  full_name text not null,
  email text not null,
  phone text not null,
  default_address text not null,
  zone text not null,
  total_orders integer not null default 0,
  total_spend numeric(12, 2) not null default 0,
  status text not null default 'Active' check (status in ('Active', 'VIP', 'Flagged')),
  created_at timestamptz not null default now()
);

-- 5. Orders (Core Delivery Pipeline)
create table if not exists public.orders (
  id text primary key,
  order_number text not null unique,
  customer_id text references public.customers(id) on delete set null,
  customer_name text not null,
  customer_phone text not null,
  partner_id text references public.partners(id) on delete set null,
  partner_name text not null,
  pickup_address text not null,
  dropoff_address text not null,
  zone text not null,
  courier_id text references public.couriers(id) on delete set null,
  courier_name text,
  vehicle_tier text not null default 'E-Bike' check (vehicle_tier in ('E-Bike', 'Cargo Bike', 'Car', 'Scooter')),
  items_summary text not null,
  order_total numeric(10, 2) not null default 0,
  delivery_fee numeric(10, 2) not null default 0,
  tip_amount numeric(10, 2) not null default 0,
  eta_minutes integer not null default 25,
  status text not null default 'Pending' check (
    status in ('Pending', 'Assigned', 'Picked Up', 'In Transit', 'Delivered', 'Cancelled')
  ),
  placed_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. Fleet & Gear Inventory
create table if not exists public.fleet_gear (
  id text primary key,
  asset_tag text not null unique,
  item_name text not null,
  category text not null check (category in ('E-Bike', 'Cargo Bike', 'Insulated Bag', 'Safety Gear', 'GPS Tracker')),
  assigned_to text,
  condition text not null default 'Good' check (condition in ('Good', 'Needs Check', 'Maintenance')),
  status text not null default 'Assigned' check (status in ('Assigned', 'Available', 'In Repair')),
  last_inspected text not null
);

-- 7. Courier & Partner Payouts
create table if not exists public.payouts (
  id text primary key,
  reference_code text not null unique,
  recipient_name text not null,
  recipient_type text not null check (recipient_type in ('Courier', 'Partner')),
  period_label text not null,
  deliveries_count integer not null default 0,
  gross_amount numeric(12, 2) not null default 0,
  fees_deducted numeric(12, 2) not null default 0,
  net_payout numeric(12, 2) not null default 0,
  status text not null default 'Pending' check (status in ('Paid', 'Processing', 'Pending')),
  paid_at text
);

-- 8. Claims & Delivery Incidents
create table if not exists public.claims (
  id text primary key,
  claim_number text not null unique,
  order_number text not null,
  partner_name text not null,
  courier_name text not null,
  issue_type text not null check (issue_type in ('Damaged Item', 'Missing Item', 'Late Delivery', 'Spill')),
  claim_amount numeric(10, 2) not null default 0,
  status text not null default 'Open' check (status in ('Open', 'Investigating', 'Resolved', 'Rejected')),
  reported_at text not null
);

-- 9. Referrals & Promo Codes
create table if not exists public.referrals (
  id text primary key,
  code text not null unique,
  campaign_name text not null,
  audience text not null check (audience in ('Customer', 'Courier', 'Partner')),
  reward_label text not null,
  uses_count integer not null default 0,
  max_uses integer not null default 500,
  status text not null default 'Active' check (status in ('Active', 'Paused', 'Expired'))
);

-- 10. FAQs
create table if not exists public.faqs (
  id text primary key,
  question text not null,
  answer text not null,
  category text not null check (category in ('Orders', 'Couriers', 'Partners', 'Billing')),
  published boolean not null default true,
  updated_at text not null
);

-- 11. Support Tickets
create table if not exists public.support_tickets (
  id text primary key,
  ticket_number text not null unique,
  requester_name text not null,
  requester_type text not null check (requester_type in ('Customer', 'Courier', 'Partner')),
  channel text not null check (channel in ('Phone/Text', 'Email', 'App')),
  subject text not null,
  order_number text,
  priority text not null default 'Normal' check (priority in ('Urgent', 'High', 'Normal')),
  status text not null default 'Open' check (status in ('Open', 'In Progress', 'Resolved')),
  created_at text not null
);

-- 12. Audit Logs
create table if not exists public.audit_logs (
  id text primary key,
  actor text not null,
  action text not null,
  module text not null,
  target_ref text not null,
  details text not null,
  created_at text not null
);

-- 13. Operations Settings (Singleton Row)
create table if not exists public.app_settings (
  id text primary key default 'default',
  company_name text not null default 'Ghost Couriers',
  hq_address text not null default '2525 Washington St., Denver, CO 80205',
  support_phone text not null default '720.429.3989',
  support_email text not null default 'info@ghostcouriers.com',
  weekday_hours text not null default '7:00 AM – 10:00 PM',
  weekend_hours text not null default '7:00 AM – 11:00 PM',
  auto_dispatch boolean not null default true,
  sla_alert_minutes integer not null default 30,
  sms_notifications boolean not null default true,
  surge_pricing_enabled boolean not null default false
);

-- Enable Row Level Security (configure policies according to your auth setup)
alter table public.zones enable row level security;
alter table public.partners enable row level security;
alter table public.couriers enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.fleet_gear enable row level security;
alter table public.payouts enable row level security;
alter table public.claims enable row level security;
alter table public.referrals enable row level security;
alter table public.faqs enable row level security;
alter table public.support_tickets enable row level security;
alter table public.audit_logs enable row level security;
alter table public.app_settings enable row level security;

-- Development policy: allow authenticated or anon admin dashboard reads/writes
-- Tighten these in production with Supabase Auth role checks.
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'zones','partners','couriers','customers','orders','fleet_gear',
    'payouts','claims','referrals','faqs','support_tickets','audit_logs','app_settings'
  ]
  loop
    execute format('drop policy if exists "Allow all for dev" on public.%I', tbl);
    execute format('create policy "Allow all for dev" on public.%I for all using (true) with check (true)', tbl);
  end loop;
end $$;
