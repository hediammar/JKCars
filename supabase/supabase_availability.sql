-- ============================================================================
-- CAR AVAILABILITY (used by the JK Car website "Show available cars" search)
-- ============================================================================
-- Run once in the Supabase SQL editor of the JK Cars project.
--
-- Why a function: car_reservations is readable by admins only (RLS), and it holds
-- customer data. This function exposes ONLY the ids of cars that are already
-- booked for a period, nothing else, so the public site can hide them.
--
-- A car is busy when a pending/confirmed reservation overlaps the requested period.
-- Both the pick-up day and the return day count (same rule as the price calculation).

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
    and coalesce(r.return_date, r.pickup_date) >= p_pickup;
$$;

revoke all on function public.get_unavailable_car_ids(date, date) from public;
grant execute on function public.get_unavailable_car_ids(date, date) to anon, authenticated;
