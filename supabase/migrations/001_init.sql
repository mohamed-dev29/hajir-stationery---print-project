-- Create orders table
create extension if not exists pgcrypto;

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique,
  device_id text,
  customer_name text,
  phone text,
  status text default 'received',
  notes text,
  total_price numeric,
  created_at timestamptz default now()
);

create table if not exists order_files (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references orders(id) on delete cascade,
  file_name text,
  file_url text,
  file_type text,
  copies int,
  paper_size text,
  color_type text,
  double_side boolean,
  binding boolean,
  lamination boolean
);

-- Enable RLS and basic policies (adjust before production)
alter table orders enable row level security;
alter table order_files enable row level security;

-- Allow anonymous inserts for customers (public bucket and insert only)
drop policy if exists "allow insert for anon" on orders;
create policy "allow insert for anon" on orders
  for insert with check (true);

drop policy if exists "allow insert files for anon" on order_files;
create policy "allow insert files for anon" on order_files
  for insert with check (true);

drop policy if exists "select order_files by anyone" on order_files;
create policy "select order_files by anyone" on order_files
  for select using (true);

-- Select policy: allow anyone to select by order_number for tracking convenience.
-- IMPORTANT: tighten this for production to avoid exposing all orders.
drop policy if exists "select orders by anyone" on orders;
create policy "select orders by anyone" on orders
  for select using (true);
