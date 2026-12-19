-- App features: trip modes, payment choice, convoys, chauffeur preferences, live trips
-- (driver location, handover code), digital inspection photos, SOS alerts and customer documents.
-- Safe to run more than once. Run it after the two earlier migrations.

-- Bookings ------------------------------------------------------------------------

alter table public.bookings add column if not exists payment_method text
  check (payment_method is null or payment_method in ('mcx_express', 'mcx_reference', 'card', 'transfer'));
alter table public.bookings add column if not exists trip_mode text
  check (trip_mode is null or trip_mode in ('leisure', 'executive', 'events', 'tourism'));
-- Several vehicles under one booking (wedding cortège, protocol convoy): [{"slug": "...", "name": "...", "qty": 2}]
alter table public.bookings add column if not exists convoy jsonb;
-- Chauffeur preferences: {"ac": 21, "music": "silence", "water": true, "language": "pt", "dress": "formal"}
alter table public.bookings add column if not exists preferences jsonb;

-- Live trip, set by staff (driver, plate) and by the driver's link (location, stage).
alter table public.bookings add column if not exists driver_name text;
alter table public.bookings add column if not exists driver_phone text;
alter table public.bookings add column if not exists vehicle_plate text;
alter table public.bookings add column if not exists trip_stage text
  check (trip_stage is null or trip_stage in ('en_route', 'delivered', 'returned'));
alter table public.bookings add column if not exists driver_lat double precision;
alter table public.bookings add column if not exists driver_lng double precision;
alter table public.bookings add column if not exists driver_seen_at timestamptz;
-- Shown to the customer; the driver types it to confirm the handover ("Chave digital").
alter table public.bookings add column if not exists handover_code text check (handover_code is null or handover_code ~ '^[0-9]{6}$');
alter table public.bookings add column if not exists handed_over_at timestamptz;

-- Secret link the driver opens on their phone. Kept apart from bookings so customers never see it.
create table if not exists public.driver_links (
  booking_id uuid primary key references public.bookings (id) on delete cascade,
  token text not null unique check (char_length(token) >= 32),
  created_at timestamptz not null default now()
);
alter table public.driver_links enable row level security;
drop policy if exists "staff read driver links" on public.driver_links;
create policy "staff read driver links" on public.driver_links for select using (public.is_staff());

-- Profiles ------------------------------------------------------------------------

alter table public.profiles add column if not exists trip_mode text
  check (trip_mode is null or trip_mode in ('leisure', 'executive', 'events', 'tourism'));
alter table public.profiles add column if not exists preferences jsonb;
-- [{"label": "home|office|airport|hotel|other", "address": "..."}]
alter table public.profiles add column if not exists addresses jsonb not null default '[]'::jsonb;
-- [{"company": "...", "nif": "..."}]
alter table public.profiles add column if not exists billing jsonb not null default '[]'::jsonb;
alter table public.profiles add column if not exists favorites text[] not null default '{}';

-- Customer documents (ID card, passport, driving licence) ----------------------------
-- Files live in the private "private-files" bucket and are only reached through short-lived
-- signed links made by the server. Only staff change the status (through the server).

create table if not exists public.customer_documents (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('id_card', 'passport', 'licence')),
  path text not null,
  status text not null default 'pending' check (status in ('pending', 'verified', 'rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index if not exists customer_documents_user_idx on public.customer_documents (user_id, created_at desc);
alter table public.customer_documents enable row level security;
drop policy if exists "read own documents" on public.customer_documents;
create policy "read own documents" on public.customer_documents
  for select using (user_id = auth.uid() or public.is_staff());

-- Digital inspection (Vistoria digital) ------------------------------------------------

create table if not exists public.inspections (
  id bigint generated always as identity primary key,
  booking_id uuid not null references public.bookings (id) on delete cascade,
  stage text not null check (stage in ('pickup', 'return')),
  shot text not null check (shot in ('front', 'back', 'left', 'right', 'odometer', 'fuel', 'other')),
  path text not null,
  taken_by text not null check (taken_by in ('customer', 'driver', 'staff')),
  created_at timestamptz not null default now()
);
create index if not exists inspections_booking_idx on public.inspections (booking_id, created_at);
alter table public.inspections enable row level security;
drop policy if exists "read inspections" on public.inspections;
create policy "read inspections" on public.inspections
  for select using (
    public.is_staff()
    or exists (select 1 from public.bookings b where b.id = booking_id and b.user_id = auth.uid())
  );

-- SOS 24/24 alerts --------------------------------------------------------------------

create table if not exists public.sos_events (
  id bigint generated always as identity primary key,
  booking_id uuid references public.bookings (id) on delete set null,
  user_id uuid references auth.users (id) on delete set null,
  kind text not null check (kind in ('flat_tyre', 'accident', 'breakdown', 'replacement', 'other')),
  lat double precision,
  lng double precision,
  phone text,
  created_at timestamptz not null default now(),
  handled_at timestamptz
);
create index if not exists sos_events_created_idx on public.sos_events (created_at desc);
alter table public.sos_events enable row level security;
drop policy if exists "staff read sos" on public.sos_events;
create policy "staff read sos" on public.sos_events for select using (public.is_staff());
drop policy if exists "staff update sos" on public.sos_events;
create policy "staff update sos" on public.sos_events for update using (public.is_staff()) with check (public.is_staff());

-- Private storage bucket for documents and inspection photos ------------------------------
-- No storage policies: only the server (service role) reads and writes it.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('private-files', 'private-files', false, 8388608, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
