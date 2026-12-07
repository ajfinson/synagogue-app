-- Announcements shown at the top of the home page.
-- Run this in the Supabase SQL editor (after the initial schema).

create table if not exists public.announcements (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (length(trim(title)) > 0),
  body        text,
  pinned      boolean not null default false,
  expires_on  date,              -- last day it is shown (synagogue's local date); null = never
  published   boolean not null default true,
  created_by  text default (auth.jwt() ->> 'email'),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

drop trigger if exists announcements_touch on public.announcements;
create trigger announcements_touch before update on public.announcements
  for each row execute function public.touch_updated_at();

alter table public.announcements enable row level security;

grant select on public.announcements to anon, authenticated;
grant insert, update, delete on public.announcements to authenticated;

drop policy if exists "announcements: public reads published" on public.announcements;
create policy "announcements: public reads published" on public.announcements
  for select using (published or public.is_admin());

drop policy if exists "announcements: admins insert" on public.announcements;
create policy "announcements: admins insert" on public.announcements
  for insert to authenticated with check (public.is_admin());

drop policy if exists "announcements: admins update" on public.announcements;
create policy "announcements: admins update" on public.announcements
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "announcements: admins delete" on public.announcements;
create policy "announcements: admins delete" on public.announcements
  for delete to authenticated using (public.is_admin());
