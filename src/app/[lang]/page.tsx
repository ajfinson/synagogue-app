import Link from "next/link";
import { lang } from "next/root-params";
import { Announcements } from "@/components/announcements";
import { CalendarView } from "@/components/calendar-view";
import { Header } from "@/components/header";
import { InstallPrompt } from "@/components/install-prompt";
import { ShabbatCard } from "@/components/shabbat-card";
import { SubscribeCard } from "@/components/subscribe-card";
import { SITE, type Locale } from "@/lib/config";
import { getAnnouncements, getPublishedEvents } from "@/lib/data";
import { getDictionary } from "@/lib/i18n";
import { getHolidayEvents, getShabbatWindows } from "@/lib/jewish-calendar";

export default async function HomePage() {
  const locale = (await lang()) as Locale;
  const d = getDictionary(locale);
  const [{ events, demo }, holidays, windows, announcements] = await Promise.all([
    getPublishedEvents(),
    getHolidayEvents(locale),
    getShabbatWindows(locale),
    getAnnouncements(),
  ]);

  return (
    <>
      <Header locale={locale} />
      {/* Leaves room to see the future-building image behind the header.
          Kept short so the Shabbat times stay above the fold on a phone. */}
      <div aria-hidden className="h-[8vh] max-h-24" />
      <main className="mx-auto w-full max-w-3xl space-y-4 px-4 pb-[max(2rem,env(safe-area-inset-bottom))]">
        {demo && (
          <p className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100">
            {d.demoBanner}
          </p>
        )}
        <Announcements items={announcements} locale={locale} />
        <ShabbatCard windows={windows} locale={locale} tz={SITE.timeZone} />
        <CalendarView events={[...events, ...holidays]} locale={locale} tz={SITE.timeZone} />
        <SubscribeCard locale={locale} />
        {/* Below the content: the prayer times are what people open the app for. */}
        <InstallPrompt locale={locale} />
        <footer className="flex justify-center gap-4 pt-2 text-xs text-muted">
          <Link href={`/${locale}/admin`} className="hover:underline">
            {d.admin.signInTitle}
          </Link>
          <span aria-hidden>·</span>
          <Link href={`/${locale}/privacy`} className="hover:underline">
            {locale === "he" ? "מדיניות פרטיות" : "Privacy policy"}
          </Link>
        </footer>
      </main>
    </>
  );
}
