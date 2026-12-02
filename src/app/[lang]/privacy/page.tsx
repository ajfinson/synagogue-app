import type { Metadata } from "next";
import Link from "next/link";
import { lang } from "next/root-params";
import { Header } from "@/components/header";
import { SITE, type Locale } from "@/lib/config";

export const metadata: Metadata = { title: "Privacy" };

const content = {
  he: {
    title: "מדיניות פרטיות",
    updated: "עודכן: דצמבר 2026",
    back: "חזרה ללוח",
    sections: [
      {
        h: "מי אנחנו",
        p: `אפליקציה זו מופעלת על ידי ${SITE.name.he} ומציגה את לוח האירועים והתפילות של הקהילה.`,
      },
      {
        h: "חברי קהילה ומבקרים",
        p: "אין צורך בהרשמה או בכניסה. איננו אוספים שמות, כתובות אימייל או מידע אישי. האפליקציה שומרת בדפדפן שלכם רק את השפה שבחרתם ופריטים לשימוש ללא חיבור לאינטרנט. כשאתם מוסיפים אירוע ליומן גוגל, אתם מועברים ל-Google ופועלים לפי מדיניות הפרטיות שלה.",
      },
      {
        h: "מנהלים",
        p: "מנהלי הלוח נכנסים עם חשבון Google. אנו מקבלים מ-Google רק את השם וכתובת האימייל, ומשתמשים בהם אך ורק כדי לוודא שהחשבון ברשימת המנהלים. איננו ניגשים לתיבת הדואר, ליומן או לכל מידע אחר בחשבון.",
      },
      {
        h: "היכן המידע נשמר",
        p: "האירועים ורשימת כתובות האימייל של המנהלים נשמרים אצל Supabase (מסד נתונים), והאתר מתארח ב-Vercel. איננו מוכרים או משתפים מידע עם אף גורם אחר.",
      },
      {
        h: "הסרה ויצירת קשר",
        p: `מנהל יכול לבקש הסרה מרשימת המנהלים בכל עת. לשאלות: ${SITE.contactEmail}`,
      },
    ],
  },
  en: {
    title: "Privacy Policy",
    updated: "Updated: December 2026",
    back: "Back to calendar",
    sections: [
      {
        h: "Who we are",
        p: `This app is run by ${SITE.name.en} and shows the community's calendar of events and prayer times.`,
      },
      {
        h: "Members and visitors",
        p: "No account or sign-in is needed. We don't collect names, email addresses or other personal information. The app only stores your language choice and offline copies of pages in your own browser. When you add an event to Google Calendar, you are sent to Google, and Google's privacy policy applies.",
      },
      {
        h: "Admins",
        p: "Calendar admins sign in with their Google account. We receive only their name and email address from Google, and use them solely to check that the account is on the admin list. We do not access their Gmail, calendar or any other account data.",
      },
      {
        h: "Where data is stored",
        p: "Events and the list of admin email addresses are stored with Supabase (database), and the site is hosted by Vercel. We do not sell or share any data with anyone else.",
      },
      {
        h: "Removal and contact",
        p: `An admin can ask to be removed from the admin list at any time. Questions: ${SITE.contactEmail}`,
      },
    ],
  },
} as const;

export default async function PrivacyPage() {
  const locale = (await lang()) as Locale;
  const c = content[locale];
  return (
    <>
      <Header locale={locale} path="/privacy" />
      <main className="mx-auto w-full max-w-3xl px-4 pb-10">
        <article className="card space-y-5 p-6">
          <header>
            <h1 className="text-2xl font-bold">{c.title}</h1>
            <p className="text-sm text-muted">{c.updated}</p>
          </header>
          {c.sections.map((s) => (
            <section key={s.h}>
              <h2 className="font-bold">{s.h}</h2>
              <p className="mt-1 leading-relaxed">{s.p}</p>
            </section>
          ))}
          <Link href={`/${locale}`} className="btn-ghost">
            {c.back}
          </Link>
        </article>
      </main>
    </>
  );
}
