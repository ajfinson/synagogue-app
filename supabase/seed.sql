-- LOCAL DEVELOPMENT ONLY (runs on `supabase start` / `supabase db reset`).
-- Sign-in codes for this address appear in the local mail viewer: http://127.0.0.1:54324
insert into public.admins (email) values ('admin@shul.test') on conflict do nothing;
