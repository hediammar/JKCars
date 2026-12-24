-- ============================================================================
-- JK CAR BACK OFFICE - one-shot Supabase setup  (admin/index.html reads and writes Supabase directly)
-- ----------------------------------------------------------------------------
-- Run this ONCE in the Supabase dashboard: SQL Editor > New query > paste > Run.
-- Safe to run again (idempotent).
--
-- WARNING - the back office has no login (as requested), and the anon key is public
-- (assets/jkcar/config.js). Section 3 therefore lets ANYONE who knows the project URL read
-- and edit reservations and contact messages. To lock it down later, protect /admin with
-- Supabase Auth and replace the "bo open ..." policies with `to authenticated`.
-- ============================================================================

-- ---------------------------------------------------------------- 1. tables / columns
alter table public.excursion_reservations add column if not exists notes text;
alter table public.airport_reservations  add column if not exists notes text;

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

create table if not exists public.car_status (
  car_id text primary key,
  status text not null default 'available' check (status in ('available', 'booked', 'maintenance', 'unavailable')),
  note text,
  until date,
  updated_at timestamptz not null default now()
);
alter table public.car_status enable row level security;

-- The public site search hides booked cars AND cars set to a non-available status in the back office.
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

-- ---------------------------------------------------------------- 2. notifications (bell)
-- A trigger writes one row per new booking. Only a non-personal summary is stored.
create table if not exists public.notifications (
  id             uuid primary key default gen_random_uuid(),
  kind           text not null check (kind in ('car', 'airport', 'excursion')),
  reservation_id uuid not null,
  reference_code text,
  summary        text not null,
  created_at     timestamptz not null default now(),
  seen_at        timestamptz
);
create index if not exists notifications_unseen_idx
  on public.notifications (created_at desc) where seen_at is null;
alter table public.notifications enable row level security;

create or replace function public.notify_car_reservation() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.notifications (kind, reservation_id, reference_code, summary)
  values (
    'car', new.id, new.reference_code,
    coalesce(new.car_name, '—') || ' · ' || to_char(new.pickup_date, 'DD/MM/YYYY') || ' → ' || to_char(coalesce(new.return_date, new.pickup_date), 'DD/MM/YYYY')
  );
  return new;
end $$;

create or replace function public.notify_airport_reservation() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.notifications (kind, reservation_id, reference_code, summary)
  values (
    'airport', new.id, new.reference_code,
    case new.airport
      when 'tunis-carthage' then 'Aéroport de Tunis-Carthage'
      when 'enfidha' then 'Aéroport d''Enfidha-Hammamet'
      when 'monastir' then 'Aéroport de Monastir'
      else coalesce(new.airport::text, '—')
    end || ' · ' || to_char(new.date, 'DD/MM/YYYY') || coalesce(' ' || new.time::text, '')
  );
  return new;
end $$;

create or replace function public.notify_excursion_reservation() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.notifications (kind, reservation_id, reference_code, summary)
  values (
    'excursion', new.id, new.reference_code,
    coalesce(new.excursion_title, '—') || ' · ' || to_char(new.date, 'DD/MM/YYYY') || ' · ' || coalesce(new.persons, 1)::text || ' pers.'
  );
  return new;
end $$;

drop trigger if exists trg_notify_car_reservation on public.car_reservations;
create trigger trg_notify_car_reservation
  after insert on public.car_reservations
  for each row execute function public.notify_car_reservation();

drop trigger if exists trg_notify_airport_reservation on public.airport_reservations;
create trigger trg_notify_airport_reservation
  after insert on public.airport_reservations
  for each row execute function public.notify_airport_reservation();

drop trigger if exists trg_notify_excursion_reservation on public.excursion_reservations;
create trigger trg_notify_excursion_reservation
  after insert on public.excursion_reservations
  for each row execute function public.notify_excursion_reservation();

-- the bell can read notifications and change ONLY seen_at
revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to anon, authenticated;
grant update (seen_at) on public.notifications to anon, authenticated;

drop policy if exists "Back office can read notifications" on public.notifications;
create policy "Back office can read notifications"
  on public.notifications for select to anon, authenticated using (true);
drop policy if exists "Back office can mark notifications seen" on public.notifications;
create policy "Back office can mark notifications seen"
  on public.notifications for update to anon, authenticated using (true) with check (true);

-- ---------------------------------------------------------------- 3. open back-office access (no login)
do $$
declare t text;
begin
  foreach t in array array['car_reservations','excursion_reservations','airport_reservations','contact_submissions','car_status']
  loop
    execute format('drop policy if exists "bo open select" on public.%I', t);
    execute format('drop policy if exists "bo open update" on public.%I', t);
    execute format('create policy "bo open select" on public.%I for select to anon using (true)', t);
    execute format('create policy "bo open update" on public.%I for update to anon using (true) with check (true)', t);
  end loop;
end $$;

drop policy if exists "bo open insert car status" on public.car_status;
create policy "bo open insert car status" on public.car_status for insert to anon with check (true);
drop policy if exists "bo open delete contact" on public.contact_submissions;
create policy "bo open delete contact" on public.contact_submissions for delete to anon using (true);

drop policy if exists "Admins manage contact submissions" on public.contact_submissions;
create policy "Admins manage contact submissions"
  on public.contact_submissions for all to authenticated using (true) with check (true);
drop policy if exists "Admins manage car status" on public.car_status;
create policy "Admins manage car status"
  on public.car_status for all to authenticated using (true) with check (true);

-- ---------------------------------------------------------------- 4. optional: realtime
do $$
begin
  alter publication supabase_realtime add table public.notifications;
exception when duplicate_object then null;
         when undefined_object then null;
end $$;
