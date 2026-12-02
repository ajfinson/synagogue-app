import Link from "next/link";
import { lang } from "next/root-params";
import { CalendarView } from "@/components/calendar-view";
import { Header } from "@/components/header";
import { InstallPrompt } from "@/components/install-prompt";
import { SubscribeCard } from "@/components/subscribe-card";
import { SITE, type Locale } from "@/lib/config";
import { getPublishedEvents } from "@/lib/data";
import { getDictionary } from "@/lib/i18n";

export default async function HomePage() {
  const locale = (await lang()) as Locale;
  const d = getDictionary(locale);
  const { events, demo } = await getPublishedEvents();

  return (
    <>
      <Header locale={locale} />
      {/* Leaves room to see the future-building image behind the header */}
      <div aria-hidden className="h-[18vh] max-h-48" />
      <main className="mx-auto w-full max-w-3xl space-y-4 px-4 pb-[max(2rem,env(safe-area-inset-bottom))]">
        {demo && (
          <p className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100">
            {d.demoBanner}
          </p>
        )}
        <InstallPrompt locale={locale} />
        <CalendarView events={events} locale={locale} tz={SITE.timeZone} />
        <SubscribeCard locale={locale} />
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
