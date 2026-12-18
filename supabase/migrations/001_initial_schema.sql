-- Momentum data foundation.
-- Apply with Supabase migrations. No secrets belong in this file.

create extension if not exists pgcrypto;

create type public.activity_visibility as enum ('private', 'public');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  introduction text not null default '',
  is_public boolean not null default false,
  accent_color text not null default '#ffad70' check (accent_color ~ '^#[0-9A-Fa-f]{6}$'),
  weekly_active_days smallint not null default 4 check (weekly_active_days between 1 and 7),
  minimum_active_days smallint not null default 3 check (minimum_active_days between 1 and 7),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.activities (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  source text not null check (source in ('strava-csv', 'strava-api', 'manual', 'other')),
  source_activity_id text not null check (length(source_activity_id) between 1 and 120),
  sport text not null check (length(sport) between 1 and 40),
  title text not null check (length(title) between 1 and 160 and title !~ '[<>]'),
  started_at timestamptz not null,
  distance_meters numeric(14, 3) not null default 0 check (distance_meters >= 0),
  moving_time_seconds integer not null default 0 check (moving_time_seconds >= 0),
  elevation_gain_meters numeric(12, 3) not null default 0 check (elevation_gain_meters >= 0),
  visibility public.activity_visibility not null default 'private',
  route_visibility public.activity_visibility not null default 'private',
  imported_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, source, source_activity_id)
);

create index activities_owner_started_at_idx on public.activities (owner_id, started_at desc);
create index activities_public_started_at_idx on public.activities (started_at desc) where visibility = 'public';

-- Keep health metrics and route geometry out of the public activity table.
create table public.activity_private_data (
  activity_id uuid primary key references public.activities(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  average_heart_rate numeric(6, 2) check (average_heart_rate is null or average_heart_rate >= 0),
  max_heart_rate numeric(6, 2) check (max_heart_rate is null or max_heart_rate >= 0),
  average_speed_mps numeric(10, 4) check (average_speed_mps is null or average_speed_mps >= 0),
  route_geojson jsonb,
  raw_file_path text,
  updated_at timestamptz not null default now()
);

create table public.import_batches (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  source text not null,
  filename text not null check (length(filename) between 1 and 255 and filename !~ '[<>]'),
  total_rows integer not null default 0 check (total_rows >= 0),
  added_rows integer not null default 0 check (added_rows >= 0),
  updated_rows integer not null default 0 check (updated_rows >= 0),
  rejected_rows integer not null default 0 check (rejected_rows >= 0),
  created_at timestamptz not null default now()
);

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(name) between 1 and 160 and name !~ '[<>]'),
  sport text,
  metric text not null check (metric in ('distance_meters', 'moving_time_seconds', 'active_days', 'elevation_gain_meters')),
  target numeric(14, 3) not null check (target > 0),
  starts_at date not null,
  ends_at date not null,
  visibility public.activity_visibility not null default 'public',
  created_at timestamptz not null default now(),
  check (ends_at >= starts_at)
);

alter table public.profiles enable row level security;
alter table public.activities enable row level security;
alter table public.activity_private_data enable row level security;
alter table public.import_batches enable row level security;
alter table public.goals enable row level security;

create policy "public profiles are readable"
  on public.profiles for select
  to anon, authenticated
  using (is_public = true or (select auth.uid()) = id);

create policy "owners manage their profile"
  on public.profiles for all
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "public activities are readable"
  on public.activities for select
  to anon, authenticated
  using (visibility = 'public' or (select auth.uid()) = owner_id);

create policy "owners manage activities"
  on public.activities for insert
  to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "owners update activities"
  on public.activities for update
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "owners delete activities"
  on public.activities for delete
  to authenticated
  using ((select auth.uid()) = owner_id);

create policy "owners manage private activity data"
  on public.activity_private_data for all
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "owners manage import batches"
  on public.import_batches for all
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "public goals are readable"
  on public.goals for select
  to anon, authenticated
  using (visibility = 'public' or (select auth.uid()) = owner_id);

create policy "owners manage goals"
  on public.goals for all
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

