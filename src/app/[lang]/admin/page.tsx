import Link from "next/link";
import { lang } from "next/root-params";
import { Suspense } from "react";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { LoginForm } from "@/components/admin/login-form";
import { Header } from "@/components/header";
import { getAdminSession } from "@/lib/admin";
import { CATEGORY_STYLE, SITE, categoryOf, type Locale } from "@/lib/config";
import { ANNOUNCEMENT_COLUMNS, EVENT_COLUMNS, type Announcement } from "@/lib/data";
import { describeRule, type EventRow } from "@/lib/events";
import { getDictionary, intlLocale } from "@/lib/i18n";
import { supabaseConfigured } from "@/lib/supabase/env";
import { dateKey, toWall } from "@/lib/time";
import { addAdmin, deleteAnnouncement, deleteEvent, removeAdmin, signOut } from "./actions";

export const metadata = { title: "Admin", robots: { index: false } };

export default async function AdminPage({ searchParams }: PageProps<"/[lang]/admin">) {
  const locale = (await lang()) as Locale;
  return (
    <>
      <Header locale={locale} path="/admin" />
      <main className="mx-auto w-full max-w-3xl space-y-4 px-4 pb-10">
        <Suspense fallback={<div className="card h-64 animate-pulse" />}>
          <AdminContent locale={locale} searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

/** Upcoming + recurring events (soonest first) vs. one-off events that already ended. */
function splitPast(rows: EventRow[]) {
  const now = Date.now();
  const isPast = (ev: EventRow) => !ev.rrule && new Date(ev.ends_at).getTime() < now;
  return { current: rows.filter((ev) => !isPast(ev)).reverse(), past: rows.filter(isPast) };
}

async function AdminContent({
  locale,
  searchParams,
}: {
  locale: Locale;
  searchParams: PageProps<"/[lang]/admin">["searchParams"];
}) {
  const d = getDictionary(locale);
  const a = d.admin;

  if (!supabaseConfigured) {
    return <p className="card p-6">{a.notConfigured}</p>;
  }

  const { supabase, email, isAdmin } = await getAdminSession();
  if (!email) return <LoginForm locale={locale} error={(await searchParams).error === "signin"} />;

  const signOutForm = (
    <form action={signOut}>
      <input type="hidden" name="lang" value={locale} />
      <button className="text-sm text-muted underline-offset-2 hover:underline">{a.signOut}</button>
    </form>
  );

  if (!isAdmin) {
    return (
      <div className="card space-y-3 p-6">
        <p>{a.notAdmin}</p>
        <p className="text-sm text-muted" dir="ltr">
          {email}
        </p>
        {signOutForm}
      </div>
    );
  }

  const [{ data: events }, { data: admins }, { data: announcements }] = await Promise.all([
    supabase.from("events").select(EVENT_COLUMNS).order("starts_at", { ascending: false }),
    supabase.from("admins").select("email").order("email"),
    supabase
      .from("announcements")
      .select(ANNOUNCEMENT_COLUMNS)
      .order("pinned", { ascending: false })
      .order("created_at", { ascending: false }),
  ]);
  const today = dateKey(new Date(), SITE.timeZone);

  const tz = SITE.timeZone;
  const fmt = new Intl.DateTimeFormat(intlLocale(locale), {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const fmtTime = new Intl.DateTimeFormat(intlLocale(locale), { timeZone: "UTC", hour: "numeric", minute: "2-digit" });
  const { current, past } = splitPast((events ?? []) as EventRow[]);

  const renderRow = (ev: EventRow) => {
    const start = toWall(new Date(ev.starts_at), tz);
    const cat = categoryOf(ev.category);
    const rule = describeRule(ev.rrule, d.recurrence, d.weekdaysShort, (k) => k, locale === "he" ? "עד" : "until");
    return (
      <li key={ev.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
        <span className={`size-2.5 shrink-0 rounded-full ${CATEGORY_STYLE[cat].dot}`} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">
            {ev.title}
            {!ev.published && (
              <span className="ms-2 rounded bg-surface-2 px-1.5 py-0.5 text-xs text-muted">{a.hidden}</span>
            )}
          </p>
          <p className="text-xs text-muted">
            {fmt.format(start)}
            {!ev.all_day && ` · ${fmtTime.format(start)}`}
            {rule && ` · ↻ ${rule}`}
          </p>
        </div>
        <div className="flex items-center gap-1 text-sm">
          <Link href={`/${locale}/admin/events/${ev.id}`} className="rounded-lg px-2 py-1 text-accent hover:bg-accent-soft">
            {a.edit}
          </Link>
          <Link
            href={`/${locale}/admin/events/new?from=${ev.id}`}
            className="rounded-lg px-2 py-1 text-muted hover:bg-surface-2"
          >
            {a.duplicate}
          </Link>
          <form action={deleteEvent}>
            <input type="hidden" name="lang" value={locale} />
            <input type="hidden" name="id" value={ev.id} />
            <ConfirmButton message={a.confirmDelete} className="rounded-lg px-2 py-1 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950">
              {a.delete}
            </ConfirmButton>
          </form>
        </div>
      </li>
    );
  };

  return (
    <>
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-black/30 px-4 py-2 text-sm text-white backdrop-blur">
        <span className="truncate" dir="ltr">
          {email}
        </span>
        <div className="flex items-center gap-4 [&_button]:text-white/85">
          <Link href={`/${locale}`} className="text-white/85 hover:underline">
            {a.backToCalendar}
          </Link>
          {signOutForm}
        </div>
      </div>

      <section className="card overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-border p-4">
          <div>
            <h2 className="text-lg font-bold">{a.announcements}</h2>
            <p className="text-sm text-muted">{a.announcementsHint}</p>
          </div>
          <Link href={`/${locale}/admin/announcements/new`} className="btn-primary shrink-0">
            + {a.newAnnouncement}
          </Link>
        </div>
        {announcements?.length ? (
          <ul className="divide-y divide-border">
            {(announcements as Announcement[]).map((n) => {
              const expired = !!n.expires_on && n.expires_on < today;
              return (
                <li key={n.id} className={`flex flex-wrap items-center gap-3 px-4 py-3 ${expired ? "opacity-60" : ""}`}>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">
                      {n.pinned && <span aria-label={d.pinned}>📌 </span>}
                      {n.title}
                      {!n.published && (
                        <span className="ms-2 rounded bg-surface-2 px-1.5 py-0.5 text-xs text-muted">{a.hidden}</span>
                      )}
                      {expired && (
                        <span className="ms-2 rounded bg-surface-2 px-1.5 py-0.5 text-xs text-muted">{a.expired}</span>
                      )}
                    </p>
                    {n.body && <p className="truncate text-xs text-muted">{n.body}</p>}
                  </div>
                  <div className="flex items-center gap-1 text-sm">
                    <Link
                      href={`/${locale}/admin/announcements/${n.id}`}
                      className="rounded-lg px-2 py-1 text-accent hover:bg-accent-soft"
                    >
                      {a.edit}
                    </Link>
                    <form action={deleteAnnouncement}>
                      <input type="hidden" name="lang" value={locale} />
                      <input type="hidden" name="id" value={n.id} />
                      <ConfirmButton
                        message={a.confirmDeleteAnnouncement}
                        className="rounded-lg px-2 py-1 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950"
                      >
                        {a.delete}
                      </ConfirmButton>
                    </form>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="p-6 text-center text-muted">{a.noAnnouncementsYet}</p>
        )}
      </section>

      <section className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-border p-4">
          <h1 className="text-lg font-bold">{a.events}</h1>
          <Link href={`/${locale}/admin/events/new`} className="btn-primary">
            + {a.newEvent}
          </Link>
        </div>
        {current.length ? (
          <ul className="divide-y divide-border">{current.map(renderRow)}</ul>
        ) : (
          <p className="p-6 text-center text-muted">{a.noEventsYet}</p>
        )}
        {past.length > 0 && (
          <details className="border-t border-border">
            <summary className="cursor-pointer px-4 py-3 text-sm text-muted">
              {locale === "he" ? "אירועים שעברו" : "Past events"} ({past.length})
            </summary>
            <ul className="divide-y divide-border opacity-75">{past.map(renderRow)}</ul>
          </details>
        )}
      </section>

      <section className="card p-4">
        <h2 className="text-lg font-bold">{a.admins}</h2>
        <p className="mt-1 text-sm text-muted">{a.adminsHint}</p>
        <ul className="mt-3 divide-y divide-border">
          {(admins ?? []).map(({ email: adminEmail }) => (
            <li key={adminEmail} className="flex items-center justify-between gap-2 py-2 text-sm">
              <span dir="ltr" className="truncate">
                {adminEmail} {adminEmail === email && <span className="text-muted">{a.you}</span>}
              </span>
              {adminEmail !== email && (
                <form action={removeAdmin}>
                  <input type="hidden" name="lang" value={locale} />
                  <input type="hidden" name="email" value={adminEmail} />
                  <button className="rounded-lg px-2 py-1 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950">
                    {a.remove}
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
        <form action={addAdmin} className="mt-3 flex gap-2">
          <input type="hidden" name="lang" value={locale} />
          <input name="email" type="email" required placeholder="name@gmail.com" className="field" dir="ltr" />
          <button className="btn-primary shrink-0">{a.addAdmin}</button>
        </form>
      </section>
    </>
  );
}
