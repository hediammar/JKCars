-- ============================================================================
-- JK Car back office: database-backed notifications
-- ----------------------------------------------------------------------------
-- A row is written by a trigger every time a reservation, an airport transfer or an
-- excursion booking is inserted. The back office bell polls this table (every 15 s) and
-- marks a notification as seen by setting `seen_at`, so a dismissed notification never
-- comes back, on any device.
--
-- Privacy: a notification only holds a non-personal summary (reference code, car /
-- airport / excursion, dates). No name, e-mail or phone is copied here, which is why the
-- back office (which has no login) can safely be given the narrow policies below.
--
-- Safe to run more than once.
-- ============================================================================

create table if not exists public.notifications (
  id             uuid primary key default gen_random_uuid(),
  kind           text not null check (kind in ('car', 'airport', 'excursion')),
  reservation_id uuid not null,
  reference_code text,
  summary        text not null,
  created_at     timestamptz not null default now(),
  seen_at        timestamptz
);

-- the bell only ever asks for unseen rows
create index if not exists notifications_unseen_idx
  on public.notifications (created_at desc) where seen_at is null;

alter table public.notifications enable row level security;

-- ----------------------------------------------------------------------------
-- Trigger functions (security definer: visitors can book, but cannot write notifications)
-- ----------------------------------------------------------------------------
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

-- ----------------------------------------------------------------------------
-- Access for the back office (no login): read notifications, and change ONLY `seen_at`
-- ----------------------------------------------------------------------------
revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to anon, authenticated;
grant update (seen_at) on public.notifications to anon, authenticated;

drop policy if exists "Back office can read notifications" on public.notifications;
create policy "Back office can read notifications"
  on public.notifications for select to anon, authenticated using (true);

drop policy if exists "Back office can mark notifications seen" on public.notifications;
create policy "Back office can mark notifications seen"
  on public.notifications for update to anon, authenticated using (true) with check (true);

-- ----------------------------------------------------------------------------
-- Optional: Supabase Realtime (the back office polls, so this is not required)
-- ----------------------------------------------------------------------------
do $$
begin
  alter publication supabase_realtime add table public.notifications;
exception when duplicate_object then null;
         when undefined_object then null;
end $$;
