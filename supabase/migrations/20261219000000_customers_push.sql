-- Customer accounts (phone sign-in) and web push notifications.
-- Safe to run more than once.

-- Customer profiles ------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (full_name is null or char_length(full_name) between 2 and 120),
  phone text,
  locale text not null default 'pt' check (locale in ('pt', 'en')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "read own profile" on public.profiles;
create policy "read own profile" on public.profiles
  for select using (id = auth.uid() or public.is_staff());
drop policy if exists "insert own profile" on public.profiles;
create policy "insert own profile" on public.profiles
  for insert with check (id = auth.uid());
drop policy if exists "update own profile" on public.profiles;
create policy "update own profile" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

-- Bookings belong to the customer who made them ---------------------------------

alter table public.bookings add column if not exists user_id uuid references auth.users (id) on delete set null;
create index if not exists bookings_user_idx on public.bookings (user_id, start_at desc);

drop policy if exists "customers read own bookings" on public.bookings;
create policy "customers read own bookings" on public.bookings
  for select using (user_id = auth.uid());

-- Push subscriptions -------------------------------------------------------------
-- One row per browser/device. Written by the app server after checking the session;
-- users can read and delete their own.

create table if not exists public.push_subscriptions (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  locale text not null default 'pt' check (locale in ('pt', 'en')),
  user_agent text,
  created_at timestamptz not null default now()
);

create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;

drop policy if exists "read own subscriptions" on public.push_subscriptions;
create policy "read own subscriptions" on public.push_subscriptions
  for select using (user_id = auth.uid());
drop policy if exists "delete own subscriptions" on public.push_subscriptions;
create policy "delete own subscriptions" on public.push_subscriptions
  for delete using (user_id = auth.uid());
