-- ============================================================================
-- JK CAR BACK OFFICE  (admin/index.html)
-- ============================================================================
-- NOT applied automatically. Run in the Supabase SQL editor only when you want the back office
-- to read/write the real project data instead of "This browser" mode.
--
-- PART A is safe: new tables + missing columns, with insert-only public access.
-- PART B is OPTIONAL and DANGEROUS: it makes customer data (names, emails, phones) readable and
--         editable by ANYONE who has the public anon key, which is shipped in assets/jkcar/config.js.
--         It exists only because the back office was requested with NO login. The proper fix is to
--         protect the back office with Supabase Auth and keep the existing "authenticated" policies.
-- ============================================================================

-- ---------------------------------------------------------------- PART A (safe)

-- booking.js already sends "notes" for excursions and airport transfers; the original schema lacks it.
alter table public.excursion_reservations add column if not exists notes text;
alter table public.airport_reservations  add column if not exists notes text;

-- Contact form messages (assets/jkcar/contact-prefill.js POSTs here).
create table if not exists public.contact_submissions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,
  message text not null,
  status text not null default 'new' check (status in ('new', 'read', 'archived')),
  created_at timestamptz not null default now()
);
alter table public.contact_submissions enable row level security;
drop policy if exists "Public can insert contact submissions" on public.contact_submissions;
create policy "Public can insert contact submissions"
  on public.contact_submissions for insert to anon, authenticated with check (true);

-- Per-car availability status managed from the back office.
create table if not exists public.car_status (
  car_id text primary key,
  status text not null default 'available' check (status in ('available', 'booked', 'maintenance', 'unavailable')),
  note text,
  until date,
  updated_at timestamptz not null default now()
);
alter table public.car_status enable row level security;

-- The public site search hides cars that are booked AND cars the back office set to a non-available status.
create or replace function public.get_unavailable_car_ids(p_pickup date, p_return date)
returns table (car_id text)
language sql
stable
security definer
set search_path = public
as $$
  select distinct r.car_id
  from public.car_reservations r
  where r.status in ('pending', 'confirmed')
    and r.pickup_date <= p_return
    and coalesce(r.return_date, r.pickup_date) >= p_pickup
  union
  select s.car_id
  from public.car_status s
  where s.status <> 'available'
    and (s.until is null or s.until >= p_pickup);
$$;
revoke all on function public.get_unavailable_car_ids(date, date) from public;
grant execute on function public.get_unavailable_car_ids(date, date) to anon, authenticated;

-- Authenticated admins (kept, matches the original design).
drop policy if exists "Admins manage contact submissions" on public.contact_submissions;
create policy "Admins manage contact submissions"
  on public.contact_submissions for all to authenticated using (true) with check (true);
drop policy if exists "Admins manage car status" on public.car_status;
create policy "Admins manage car status"
  on public.car_status for all to authenticated using (true) with check (true);

-- ---------------------------------------------------------------- PART B (optional, OPEN ACCESS)
-- Uncomment ONLY if you accept that anyone can read and change reservations and messages.
--
-- do $$
-- declare t text;
-- begin
--   foreach t in array array['car_reservations','excursion_reservations','airport_reservations','contact_submissions','car_status']
--   loop
--     execute format('drop policy if exists "bo open select" on public.%I', t);
--     execute format('drop policy if exists "bo open update" on public.%I', t);
--     execute format('create policy "bo open select" on public.%I for select to anon using (true)', t);
--     execute format('create policy "bo open update" on public.%I for update to anon using (true) with check (true)', t);
--   end loop;
-- end $$;
-- create policy "bo open insert car status" on public.car_status for insert to anon with check (true);
-- create policy "bo open delete contact" on public.contact_submissions for delete to anon using (true);
