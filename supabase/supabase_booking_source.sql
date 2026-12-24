-- Tag website vs back-office reservations so Orca can commission only website bookings (20%).
-- Run once in the JK Car Supabase SQL editor (project hjaetvofotpbxzncpeqq).

alter table public.car_reservations
  add column if not exists booking_source text not null default 'website';

alter table public.excursion_reservations
  add column if not exists booking_source text not null default 'website';

alter table public.airport_reservations
  add column if not exists booking_source text not null default 'website';

alter table public.car_reservations
  drop constraint if exists car_reservations_booking_source_check;
alter table public.car_reservations
  add constraint car_reservations_booking_source_check
  check (booking_source = any (array['website'::text, 'backoffice'::text]));

alter table public.excursion_reservations
  drop constraint if exists excursion_reservations_booking_source_check;
alter table public.excursion_reservations
  add constraint excursion_reservations_booking_source_check
  check (booking_source = any (array['website'::text, 'backoffice'::text]));

alter table public.airport_reservations
  drop constraint if exists airport_reservations_booking_source_check;
alter table public.airport_reservations
  add constraint airport_reservations_booking_source_check
  check (booking_source = any (array['website'::text, 'backoffice'::text]));

comment on column public.car_reservations.booking_source is 'website = public booking form; backoffice = admin-created (no Orca commission)';
comment on column public.excursion_reservations.booking_source is 'website = public booking form; backoffice = admin-created (no Orca commission)';
comment on column public.airport_reservations.booking_source is 'website = public booking form; backoffice = admin-created (no Orca commission)';
