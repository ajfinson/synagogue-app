-- Synagogue app: initial schema
-- Run this in the Supabase SQL editor (or with `supabase db push`).

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Admins: anyone whose email is in this table can sign in and manage events.
-- ---------------------------------------------------------------------------
create table if not exists public.admins (
  email      text primary key check (email = lower(email) and position('@' in email) > 1),
  added_by   text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Events. Recurring events store an RRULE (without DTSTART), e.g.
--   FREQ=WEEKLY;BYDAY=FR;UNTIL=20271231T235959Z
-- The rule is expanded in the synagogue's local time zone.
-- exdates = local dates (YYYY-MM-DD) on which an occurrence is skipped.
-- ---------------------------------------------------------------------------
create table if not exists public.events (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (length(trim(title)) > 0),
  description text,
  location    text,
  starts_at   timestamptz not null,
  ends_at     timestamptz not null,
  all_day     boolean not null default false,
  category    text not null default 'general',
  rrule       text,
  exdates     date[] not null default '{}',
  published   boolean not null default true,
  created_by  text default (auth.jwt() ->> 'email'),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint events_time_order check (ends_at >= starts_at)
);

create index if not exists events_starts_at_idx on public.events (starts_at);

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists events_touch on public.events;
create trigger events_touch before update on public.events
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.admins
    where email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- Used by the sign-in form so codes are only emailed to admins.
create or replace function public.is_admin_email(p_email text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.admins where email = lower(trim(p_email)));
$$;

grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_admin_email(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.events enable row level security;
alter table public.admins enable row level security;

drop policy if exists "events: public reads published" on public.events;
create policy "events: public reads published" on public.events
  for select using (published or public.is_admin());

drop policy if exists "events: admins insert" on public.events;
create policy "events: admins insert" on public.events
  for insert to authenticated with check (public.is_admin());

drop policy if exists "events: admins update" on public.events;
create policy "events: admins update" on public.events
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "events: admins delete" on public.events;
create policy "events: admins delete" on public.events
  for delete to authenticated using (public.is_admin());

drop policy if exists "admins: admins read" on public.admins;
create policy "admins: admins read" on public.admins
  for select to authenticated using (public.is_admin());

drop policy if exists "admins: admins add" on public.admins;
create policy "admins: admins add" on public.admins
  for insert to authenticated with check (public.is_admin());

-- Admins can remove other admins, but never themselves (avoids lock-out).
drop policy if exists "admins: admins remove others" on public.admins;
create policy "admins: admins remove others" on public.admins
  for delete to authenticated
  using (public.is_admin() and email <> lower(auth.jwt() ->> 'email'));

-- ---------------------------------------------------------------------------
-- First admin: replace with a real email, then run once.
-- ---------------------------------------------------------------------------
-- insert into public.admins (email) values ('rabbi@example.com');
