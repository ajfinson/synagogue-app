-- LOCAL DEVELOPMENT ONLY (runs on `supabase start` / `supabase db reset`).
insert into public.admins (email) values ('admin@shul.test') on conflict do nothing;
