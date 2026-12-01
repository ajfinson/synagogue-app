# Synagogue App

An installable web app (PWA) with the synagogue's events calendar, in Hebrew and English.

- **Public, no login:** upcoming list + month view, Hebrew dates, and "Add to Google Calendar" for one date or a whole recurring series. Also offers an `.ics` download and a subscription feed at `/calendar.ics`.
- **Admins:** click "Sign in with Google" at `/he/admin` or `/en/admin`. Anyone whose Google (Gmail) address is on the admins list gets in. From there they can create, edit, duplicate and delete events (including recurring ones and skipped dates) and add or remove admin Gmail addresses. No passwords, codes or emails to set up.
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

The schema and a test admin row (`admin@shul.test`, see `supabase/seed.sql`) are loaded automatically. Google sign-in is off locally unless you add your own Google OAuth keys (see `supabase/config.jsonc`). To wipe and reload the local database, run `npx supabase db reset`.

## Connect Supabase and Google sign-in (one time, free)

1. **Supabase:** create a free project at supabase.com.
2. **SQL Editor:** paste and run `supabase/migrations/20261201000000_init.sql`. Then add the first admin's Gmail:
   ```sql
   insert into public.admins (email) values ('first.admin@gmail.com');
   ```
3. **Google Cloud Console** (console.cloud.google.com, any Google account):
   1. Create a project, then go to **APIs & Services → OAuth consent screen**. Choose External, enter the app name and your email, and publish it.
   2. Go to **Credentials → Create credentials → OAuth client ID → Web application**.
   3. Under **Authorized redirect URIs**, add `https://<your-project>.supabase.co/auth/v1/callback`. Supabase shows this exact URL on its Google provider page.
   4. Copy the **Client ID** and **Client secret**.
4. **Supabase → Authentication → Sign In / Providers:**
   - **Google:** turn on and paste the Client ID and secret.
   - **Email:** turn **off**. Admins only use Google.
5. **Supabase → Authentication → URL Configuration:**
   - **Site URL:** your app's URL, e.g. `https://synagogue-app.vercel.app`.
   - **Redirect URLs:** add `https://synagogue-app.vercel.app/auth/callback` and `http://localhost:3000/auth/callback`.
6. **Project Settings → API:** copy the URL and the publishable key into `.env.local` (see `.env.example`), and into Vercel's environment variables.

From then on, admins add each other from the dashboard. Only accounts that sign in through Google count as admins; this is enforced in the database too.

## Deploy (free)

1. Import the GitHub repo (`ajfinson/synagogue-app`) in Vercel.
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
