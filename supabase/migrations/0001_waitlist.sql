-- Waitlist for the DJ SetPrep launch.
-- The anon key may INSERT a row and nothing else: no select, update or delete.
-- Read the list from the Supabase dashboard or with the service role key only.

create table if not exists public.waitlist (
  id           uuid primary key default gen_random_uuid(),
  email        text not null unique
               check (email = lower(email))
               check (char_length(email) between 3 and 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  dj_software  text check (dj_software in ('rekordbox', 'serato', 'traktor', 'engine', 'other')),
  consent_text text not null check (char_length(consent_text) between 10 and 500),
  source       text not null default 'landing' check (char_length(source) <= 40),
  created_at   timestamptz not null default now()
);

comment on table public.waitlist is
  'Launch waitlist. Personal data: emails. Delete rows on request and once launch emails are done.';

alter table public.waitlist enable row level security;

-- Clear any default grants, then allow insert only.
revoke all on public.waitlist from anon, authenticated;
grant insert (email, dj_software, consent_text, source) on public.waitlist to anon;

drop policy if exists "anon can join waitlist" on public.waitlist;
create policy "anon can join waitlist"
  on public.waitlist
  for insert
  to anon
  with check (source = 'landing');
