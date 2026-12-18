-- E.CHABANGO Rent-a-Car: initial schema.
-- Public visitors can read the active fleet. Everything else is staff-only through row-level security.
-- Booking requests are written by the app server with the service-role key, after validation and pricing.
-- Safe to run more than once: every statement skips or replaces what already exists.

create extension if not exists pgcrypto;

-- Staff -----------------------------------------------------------------------

create table if not exists public.staff (
  user_id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  role text not null default 'agent' check (role in ('admin', 'agent', 'driver')),
  created_at timestamptz not null default now()
);

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.staff where user_id = auth.uid());
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.staff where user_id = auth.uid() and role = 'admin');
$$;

alter table public.staff enable row level security;

drop policy if exists "staff read staff" on public.staff;
create policy "staff read staff" on public.staff
  for select using (public.is_staff());
drop policy if exists "admins manage staff" on public.staff;
create policy "admins manage staff" on public.staff
  for all using (public.is_admin()) with check (public.is_admin());

-- Fleet -----------------------------------------------------------------------

create table if not exists public.vehicles (
  slug text primary key check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  category text not null check (category in ('luxury', 'executive', 'economy', 'suv', 'van', 'limousine')),
  seats int not null check (seats > 0),
  bags int not null default 0 check (bags >= 0),
  transmission text not null default 'automatic' check (transmission in ('automatic', 'manual')),
  list_price_per_day int check (list_price_per_day is null or list_price_per_day >= 0),
  price_per_day int check (price_per_day is null or price_per_day >= 0),
  image text not null,
  self_drive boolean not null default true,
  featured boolean not null default false,
  sort_order int not null default 100,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.vehicles enable row level security;

drop policy if exists "anyone reads active vehicles" on public.vehicles;
create policy "anyone reads active vehicles" on public.vehicles
  for select using (active or public.is_staff());
drop policy if exists "admins manage vehicles" on public.vehicles;
create policy "admins manage vehicles" on public.vehicles
  for all using (public.is_admin()) with check (public.is_admin());

-- Bookings --------------------------------------------------------------------

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique check (reference ~ '^ECH-[0-9A-Z]{6}$'),
  status text not null default 'requested'
    check (status in ('requested', 'confirmed', 'paid', 'in_progress', 'completed', 'cancelled')),
  service text not null check (service in ('self_drive', 'with_driver', 'transfer', 'event', 'protocol')),
  vehicle_slug text references public.vehicles (slug) on update cascade on delete set null,
  vehicle_name text,
  start_at timestamptz not null,
  end_at timestamptz not null,
  pickup_location text not null check (pickup_location in ('office', 'airport_aiaan', 'airport_4fev', 'address')),
  pickup_address text,
  return_location text not null check (return_location in ('office', 'airport_aiaan', 'airport_4fev', 'address')),
  return_address text,
  flight_number text,
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  company_name text,
  company_nif text,
  extras text[] not null default '{}',
  notes text,
  locale text not null default 'pt' check (locale in ('pt', 'en')),
  days int not null check (days > 0),
  estimated_total_kz bigint,
  staff_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_at > start_at)
);

create index if not exists bookings_start_idx on public.bookings (start_at);
create index if not exists bookings_status_idx on public.bookings (status);
create index if not exists bookings_vehicle_idx on public.bookings (vehicle_slug, start_at, end_at);

alter table public.bookings enable row level security;

drop policy if exists "staff read bookings" on public.bookings;
create policy "staff read bookings" on public.bookings
  for select using (public.is_staff());
drop policy if exists "staff update bookings" on public.bookings;
create policy "staff update bookings" on public.bookings
  for update using (public.is_staff()) with check (public.is_staff());

-- Status history, written by a trigger so it cannot be skipped.
create table if not exists public.booking_events (
  id bigint generated always as identity primary key,
  booking_id uuid not null references public.bookings (id) on delete cascade,
  status text not null,
  actor uuid,
  created_at timestamptz not null default now()
);

alter table public.booking_events enable row level security;

drop policy if exists "staff read booking events" on public.booking_events;
create policy "staff read booking events" on public.booking_events
  for select using (public.is_staff());

create or replace function public.bookings_touch()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.booking_events (booking_id, status, actor) values (new.id, new.status, auth.uid());
  elsif new.status is distinct from old.status then
    new.updated_at := now();
    insert into public.booking_events (booking_id, status, actor) values (new.id, new.status, auth.uid());
  else
    new.updated_at := now();
  end if;
  return new;
end;
$$;

create or replace trigger bookings_touch_insert after insert on public.bookings
  for each row execute function public.bookings_touch();
create or replace trigger bookings_touch_update before update on public.bookings
  for each row execute function public.bookings_touch();
