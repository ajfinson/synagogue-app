# Synagogue App

An installable web app (PWA) with the synagogue's events calendar, in Hebrew and English.

- **Public, no login:** upcoming list + month view, Hebrew dates, and "Add to Google Calendar" for one date or a whole recurring series. Also offers an `.ics` download and a subscription feed at `/calendar.ics`.
- **Admins:** sign in with a code sent by email at `/he/admin` or `/en/admin`. From there they can create, edit, duplicate and delete events (including recurring ones and skipped dates) and manage the list of admin emails.
- **Stack:** Next.js 16 (App Router, Cache Components) + Supabase, deployed on Vercel.

Without Supabase settings the app runs in **demo mode** with sample events.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000 (redirects to /he or /en)
```

## Local Supabase (Docker, no account needed)

```bash
npx supabase start -x edge-runtime,logflare,vector,imgproxy,realtime,storage-api,supavisor
npx supabase status        # prints the API URL and publishable key for .env.local
```

The schema and a test admin (`admin@shul.test`, see `supabase/seed.sql`) are loaded automatically. Sign-in codes don't go out as real email; they show up in the local mail viewer at http://127.0.0.1:54324. To wipe and reload the local database, run `npx supabase db reset`.

## Connect Supabase (one time)

1. Create a free project at supabase.com.
2. **SQL Editor:** paste and run `supabase/migrations/20261201000000_init.sql`. Then add the first admin:
   ```sql
   insert into public.admins (email) values ('first.admin@example.com');
   ```
3. **Authentication → Email Templates:** for both **Magic Link** and **Confirm signup**, set the subject to `Your sign-in code` and paste in the body of `supabase/templates/sign-in-code.html`. It contains `{{ .Token }}`, the 6-digit code. The app signs in with this code, not the link, so it also works inside the installed app.
4. **Project Settings → API:** copy the URL and the publishable (anon) key into `.env.local` (see `.env.example`).
5. Restart `npm run dev`.

The built-in Supabase email sender is limited to a few emails per hour. That's fine for a handful of admins. If you need more, add SMTP (for example Resend) under Authentication → SMTP.

## Deploy (free)

1. Push the repo to GitHub and import it in Vercel.
2. Add the same env vars in Vercel → Settings → Environment Variables.
3. The app is live at `https://<project>.vercel.app`. Later, add the synagogue's domain under Vercel → Domains.

## Branding

The current logo and background are **placeholders**.

- **Logo:** replace `public/logo.svg` (or point `SITE.logo` in `src/lib/config.ts` at a PNG). Then regenerate the app icons:
  ```bash
  node scripts/generate-icons.mjs public/logo.svg
  ```
- **Background:** put the building render in `public/` (a large JPG or WebP) and set `SITE.backgroundImage`.
- **Names, tagline, time zone, theme color:** all in `src/lib/config.ts`.

## How things work

| Piece | Where |
| --- | --- |
| Locale routing (`/he`, `/en`), session refresh | `src/proxy.ts` |
| Public events (cached, refreshed on admin save) | `src/lib/data.ts` |
| Recurrence expansion (DST-safe, local time) | `src/lib/events.ts`, `src/lib/time.ts` |
| Google links + iCalendar | `src/lib/calendar-links.ts` |
| Admin pages + server actions | `src/app/[lang]/admin/` |
| Database + security (RLS) | `supabase/migrations/20261201000000_init.sql` |
| Offline / install | `public/sw.js`, `src/app/manifest.ts` |

## Later: push notifications (V2)

The service worker is already registered, so push can be added on top of it:

- VAPID keys
- a `push_subscriptions` table
- a "Notify subscribers" button on events
- `push` / `notificationclick` handlers in `public/sw.js`

On iPhone, push only works once the app is added to the Home Screen.
