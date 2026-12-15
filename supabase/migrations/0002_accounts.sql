-- DJ SetPrep accounts: profiles, tracks and sets, each private to its owner.
--
-- Security model
--   * Row Level Security on every table: a signed-in user can only see and
--     change rows where user_id = their own id. The anon role gets nothing.
--   * The plan lives on profiles and users cannot change it (no update grant).
--     Stripe will set it later with the service role.
--   * Plan limits (tracks, sets) are enforced here as well as in the app, so
--     they cannot be bypassed by calling the API directly.
--   * delete_my_account() lets a user delete their own login and all data.
--
-- Safe to run more than once.

-- ------------------------------------------------------------- profiles

create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  plan        text not null default 'free' check (plan in ('free', 'pro')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table public.profiles is 'One row per user. plan is set by billing (service role) only.';

alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;

drop policy if exists "read own profile" on public.profiles;
create policy "read own profile" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

-- Create a profile for every new sign-up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;
revoke all on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Profiles for anyone who signed up before this migration.
insert into public.profiles (id) select id from auth.users on conflict (id) do nothing;

-- --------------------------------------------------------------- tracks

create table if not exists public.tracks (
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id            text not null check (char_length(id) between 1 and 100),
  title         text not null check (char_length(title) between 1 and 200),
  artist        text not null check (char_length(artist) between 1 and 200),
  bpm           numeric(6, 2) not null check (bpm between 40 and 250),
  musical_key   text check (char_length(musical_key) <= 12),
  camelot_key   text check (camelot_key ~ '^(1[0-2]|[1-9])[AB]$'),
  duration_sec  integer not null check (duration_sec between 1 and 10800),
  genre         text check (char_length(genre) <= 60),
  energy        smallint not null check (energy between 1 and 10),
  energy_unset  boolean not null default false,
  rating        smallint not null default 0 check (rating between 0 and 5),
  date_added    timestamptz not null,
  source        text not null check (source in ('sample', 'manual', 'rekordbox')),
  rekordbox_id  text check (char_length(rekordbox_id) <= 64),
  -- A fingerprint of the file location (for duplicate detection), never the path itself.
  location      text check (char_length(location) <= 64),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  primary key (user_id, id)
);

comment on table public.tracks is 'Track metadata a user imported or entered. No audio is stored.';

-- --------------------------------------------------------------- sets

create table if not exists public.sets (
  user_id               uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id                    text not null check (char_length(id) between 1 and 100),
  name                  text not null check (char_length(name) between 1 and 120),
  target_duration_min   integer not null check (target_duration_min between 10 and 720),
  start_bpm             numeric(6, 2) not null check (start_bpm between 40 and 250),
  end_bpm               numeric(6, 2) not null check (end_bpm between 40 and 250),
  -- Running order: track ids in play order.
  track_ids             text[] not null default '{}' check (cardinality(track_ids) <= 1000),
  version               integer not null default 1 check (version >= 1),
  version_of            text check (char_length(version_of) <= 100),
  notes                 text check (char_length(notes) <= 2000),
  transition_overrides  jsonb not null default '{}'::jsonb
                        check (jsonb_typeof(transition_overrides) = 'object' and pg_column_size(transition_overrides) <= 262144),
  reviewed_at           timestamptz,
  exported_at           timestamptz,
  created_at            timestamptz not null,
  updated_at            timestamptz not null,
  primary key (user_id, id)
);

comment on table public.sets is 'A user''s planned DJ sets and running orders.';

-- ------------------------------------------------- RLS: owner only

alter table public.tracks enable row level security;
alter table public.sets enable row level security;

revoke all on public.tracks, public.sets from anon, authenticated;
grant select, insert, update, delete on public.tracks, public.sets to authenticated;

drop policy if exists "own tracks" on public.tracks;
create policy "own tracks" on public.tracks
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "own sets" on public.sets;
create policy "own sets" on public.sets
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- ------------------------------------------------------- plan limits

-- Keep in step with src/lib/billing/plans.ts. null = no limit.
create or replace function public.plan_limit(p_user uuid, p_what text)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when coalesce((select plan from public.profiles where id = p_user), 'free') = 'pro' then null
    when p_what = 'tracks' then 500
    when p_what = 'sets' then 3
  end;
$$;
revoke all on function public.plan_limit(uuid, text) from public, anon, authenticated;

create or replace function public.enforce_plan_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  lim integer := public.plan_limit(new.user_id, tg_argv[0]);
  used integer;
begin
  if lim is null then
    return new;
  end if;
  -- Serialise inserts per user so parallel requests cannot overshoot.
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text || tg_argv[0], 0));
  if tg_argv[0] = 'tracks' then
    -- An upsert of an existing row is an edit, not a new track.
    if exists (select 1 from public.tracks where user_id = new.user_id and id = new.id) then
      return new;
    end if;
    select count(*) into used from public.tracks where user_id = new.user_id;
  else
    if exists (select 1 from public.sets where user_id = new.user_id and id = new.id) then
      return new;
    end if;
    select count(*) into used from public.sets where user_id = new.user_id;
  end if;
  if used >= lim then
    raise exception 'plan_limit_%: the Free plan allows % %', tg_argv[0], lim, tg_argv[0]
      using errcode = 'P0001', hint = 'Upgrade to Pro or delete some first.';
  end if;
  return new;
end;
$$;
revoke all on function public.enforce_plan_limit() from public, anon, authenticated;

drop trigger if exists tracks_plan_limit on public.tracks;
create trigger tracks_plan_limit before insert on public.tracks
  for each row execute function public.enforce_plan_limit('tracks');

drop trigger if exists sets_plan_limit on public.sets;
create trigger sets_plan_limit before insert on public.sets
  for each row execute function public.enforce_plan_limit('sets');

-- ------------------------------------------------------- housekeeping

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists tracks_touch on public.tracks;
create trigger tracks_touch before update on public.tracks
  for each row execute function public.touch_updated_at();

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- ------------------------------------------------- delete my account

-- Deletes the caller's login; tracks, sets and profile go with it (on delete cascade).
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  delete from auth.users where id = uid;
end;
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
