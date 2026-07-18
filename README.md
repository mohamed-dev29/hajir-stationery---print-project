# Stationery Printing App

Frontend scaffolded with Vite + React + Tailwind. Uses Supabase for backend, storage and realtime.

## Setup

1. Install dependencies

```bash
cd "the app"
npm install
```

2. Create a `.env` file with Supabase keys

```
VITE_SUPABASE_URL=https://xyz.supabase.co
VITE_SUPABASE_ANON_KEY=public-anon-key

Note: some setups provide `VITE_SUPABASE_PUBLISHABLE_KEY` instead of `VITE_SUPABASE_ANON_KEY`. The client accepts either name, but please prefer `VITE_SUPABASE_ANON_KEY`.
```

3. Run the database migration

- Supabase Dashboard → SQL Editor → New query
- Copy contents of `supabase/migrations/001_init.sql` and paste into the editor
- Click "Run"

4. Create the storage bucket

- Supabase Dashboard → Storage → Create bucket
- Name: `printing-files`
- Visibility: **PUBLIC** (so customers can upload files)
- Click "Create"

5. Run dev server

```bash
npm run dev
```

6. Test the app

- http://localhost:5173 → Upload → fill form → submit
- Should see "Order Submitted" with order number
- Try Track page to check order status

## Supabase Schema (SQL)

Run these in Supabase SQL editor:

```sql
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
```

## RLS Examples

Enable RLS on `orders` and allow insert for anon role:

```sql
alter table orders enable row level security;

create policy "allow insert for anon" on orders
  for insert using (true) with check (true);

-- allow select only by order_number (for tracking)
create policy "select by order_number" on orders
  for select using (true) with check (true);

-- admin policies: create a role or rely on service role for admin actions
```

## Notes

- This scaffold includes device id generation in `src/lib/device.ts`.
- Uploads store files in `printing-files` bucket.
- Admin dashboard is rudimentary and expects authenticated admin session (use Supabase auth or service role for admin).
# hajir-stationery---print-project
