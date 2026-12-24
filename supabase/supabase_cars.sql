-- ============================================================================
-- JK CAR: fleet stored in Supabase (public.cars)
-- ----------------------------------------------------------------------------
-- The public site (car list, home slider, car page, search results) and the back office
-- read the fleet from this table. To add / edit / hide a car, change a row here
-- (Supabase > Table editor > cars). `active = false` hides a car from the public site.
-- Reservations keep pointing at the car with `car_id` = cars.id (text).
-- Read-only for the public key: prices can only be changed from the Supabase dashboard.
-- Safe to run more than once (upsert).
-- ============================================================================

create table if not exists public.cars (
  id            text primary key,
  slug          text not null unique,
  name          text not null,
  brand         text,
  model         text,
  year          integer,
  description   text,
  price         numeric(10, 2) not null check (price >= 0),
  seats         integer not null default 5,
  transmission  text not null default 'Manual',
  luggage       integer not null default 0,
  fuel          text not null default 'Petrol',
  image         text,
  features      text[] not null default '{}',
  gallery       text[] not null default '{}',
  active        boolean not null default true,
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists cars_active_sort_idx on public.cars (active, sort_order);

alter table public.cars enable row level security;
revoke all on public.cars from anon, authenticated;
grant select on public.cars to anon, authenticated;

drop policy if exists "Anyone can read cars" on public.cars;
create policy "Anyone can read cars" on public.cars for select to anon, authenticated using (true);

create or replace function public.touch_cars_updated_at() returns trigger
language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists trg_cars_updated_at on public.cars;
create trigger trg_cars_updated_at before update on public.cars
  for each row execute function public.touch_cars_updated_at();

insert into public.cars (id, slug, name, brand, model, year, description, price, seats, transmission, luggage, fuel, image, features, gallery, active, sort_order) values
('1', 'kia-rio', 'Kia Rio', 'Kia', 'Rio', 2024, 'Compact 5-door hatchback with a 1.2L petrol engine. Easy to drive and park, economical, and comfortable for four adults in town or on the highway.', 120, 5, 'Manual', 3, 'Petrol', 'assets/carsCovers/rio.png', array['Air conditioning', 'Bluetooth & USB audio', 'Power windows', 'Remote central locking', 'ABS & airbags', 'Boot space: 325 L']::text[], array['assets/cars/rio/1.jpg', 'assets/cars/rio/2.jpg']::text[], true, 10),
('2', 'hyundai-i20', 'Hyundai i20', 'Hyundai', 'i20', 2024, 'Modern supermini with a 1.2L petrol engine and a roomy 352 L boot for its size. A practical, fuel-efficient choice for couples, small families and city trips.', 150, 5, 'Manual', 3, 'Petrol', 'assets/carsCovers/i20.png', array['Air conditioning', 'Bluetooth & USB audio', 'Power windows', 'Remote central locking', 'ABS & airbags', 'Boot space: 352 L']::text[], array['assets/cars/i20/1.avif', 'assets/cars/i20/2.avif', 'assets/cars/i20/3.avif', 'assets/cars/i20/4.avif']::text[], true, 20),
('3', 'hyundai-i10', 'Hyundai i10', 'Hyundai', 'i10', 2024, 'Small city car with a 1.0L petrol engine. Very easy to park and very economical, ideal for short trips and tight streets. Best for 2 to 3 people with light luggage.', 110, 5, 'Manual', 2, 'Petrol', 'assets/carsCovers/i10.png', array['Air conditioning', 'Bluetooth & USB audio', 'Power windows', 'Remote central locking', 'ABS & airbags', 'Boot space: 252 L']::text[], array['assets/cars/i10/2.avif', 'assets/cars/i10/1.avif', 'assets/cars/i10/3.avif', 'assets/cars/i10/4.avif']::text[], true, 30),
('4', 'dacia-sandero-stepway', 'Dacia Sandero Stepway', 'Dacia', 'Sandero Stepway', 2024, 'Crossover-styled hatchback with a 1.0L turbo petrol engine, higher ground clearance and roof bars. Comfortable on rough roads and a 328 L boot for the family trip.', 120, 5, 'Manual', 3, 'Petrol', 'assets/carsCovers/stepway.png', array['Air conditioning', 'Bluetooth & USB audio', 'Power windows', 'Remote central locking', 'ABS & airbags', 'Boot space: 328 L']::text[], array['assets/cars/stepway/1.webp', 'assets/cars/stepway/2.webp', 'assets/cars/stepway/3.webp', 'assets/cars/stepway/4.webp']::text[], true, 40),
('5', 'mg-5', 'MG 5', 'Morris Garage', 'MG5', 2024, 'Spacious 4-door saloon with a 1.5L petrol engine and a large 401 L boot. A comfortable choice for longer drives and business trips.', 150, 5, 'Manual', 4, 'Petrol', 'assets/carsCovers/mg5.png', array['Air conditioning', 'Bluetooth & USB audio', 'Power windows', 'Remote central locking', 'ABS & airbags', 'Boot space: 401 L']::text[], array['assets/cars/mg5/mg%20(1).avif', 'assets/cars/mg5/mg%20(2).webp', 'assets/cars/mg5/mg%20(3).webp', 'assets/cars/mg5/mg%20(4).webp']::text[], true, 50),
('6', 'suzuki-swift', 'Suzuki Swift', 'Suzuki', 'Swift', 2024, 'Light and agile compact hatchback with a 1.2L petrol engine and very low fuel consumption. Great for city driving and coastal roads. Best for up to 4 people with light luggage.', 110, 5, 'Manual', 2, 'Petrol', 'assets/carsCovers/swift.png', array['Air conditioning', 'Bluetooth & USB audio', 'Power windows', 'Remote central locking', 'ABS & airbags', 'Boot space: 265 L']::text[], array['assets/cars/swift/swift%20(1).jpg', 'assets/cars/swift/swift%20(2).jpg', 'assets/cars/swift/swift%20(3).jpg']::text[], true, 60),
('7', 'dacia-sandero', 'Dacia Sandero', 'Dacia', 'Sandero', 2024, 'Practical 5-door hatchback with a 1.0L turbo petrol engine. Good space for passengers, a 328 L boot and low running costs.', 120, 5, 'Manual', 3, 'Petrol', 'assets/carsCovers/sandero.png', array['Air conditioning', 'Bluetooth & USB audio', 'Power windows', 'Remote central locking', 'ABS & airbags', 'Boot space: 328 L']::text[], array['assets/cars/sandero/sandero%20(2).jpg', 'assets/cars/sandero/sandero%20(1).jpg', 'assets/cars/sandero/sandero%20(3).jpg']::text[], true, 70),
('9', 'dacia-logan', 'Dacia Logan', 'Dacia', 'Logan', 2024, '4-door saloon with a 1.0L turbo petrol engine and one of the largest boots in its class (528 L). Perfect for families or groups with lots of luggage.', 160, 5, 'Manual', 5, 'Petrol', 'assets/carsCovers/logan.png', array['Air conditioning', 'Bluetooth & USB audio', 'Power windows', 'Remote central locking', 'ABS & airbags', 'Boot space: 528 L']::text[], array['assets/cars/logan/1.jpg', 'assets/cars/logan/2.jpg', 'assets/cars/logan/3.jpg', 'assets/cars/logan/4.jpg']::text[], true, 80),
('10', 'suzuki-ertiga', 'Suzuki Ertiga', 'Suzuki', 'Ertiga', 2024, '7-seat family MPV with a 1.5L petrol engine and three rows of seats. Boot is 209 L with all seats in use (more when the third row is folded). Ideal for larger groups.', 300, 7, 'Manual', 2, 'Petrol', 'assets/carsCovers/ertiga.png', array['Air conditioning', 'Bluetooth & USB audio', 'Power windows', 'Remote central locking', 'ABS & airbags', '7 seats (3 rows)', 'Rear AC vents', 'Boot space: 209 L']::text[], array['assets/cars/Suzuki/ertiga1.webp', 'assets/cars/Suzuki/ertiga2.jpg']::text[], true, 90)
on conflict (id) do update set
  slug = excluded.slug, name = excluded.name, brand = excluded.brand, model = excluded.model, year = excluded.year,
  description = excluded.description, price = excluded.price, seats = excluded.seats, transmission = excluded.transmission,
  luggage = excluded.luggage, fuel = excluded.fuel, image = excluded.image, features = excluded.features,
  gallery = excluded.gallery, sort_order = excluded.sort_order;
