// Edit these to match the synagogue. Everything here is safe to change.
export const SITE = {
  name: { he: "בית הכנסת", en: "Our Synagogue" },
  shortName: { he: "בית הכנסת", en: "Synagogue" },
  tagline: {
    he: "לוח האירועים והתפילות של הקהילה",
    en: "Community events & prayer times",
  },
  // IANA time zone the synagogue is in. All event times are shown in this zone.
  timeZone: process.env.NEXT_PUBLIC_SYNAGOGUE_TZ || "Asia/Jerusalem",
  defaultLocation: "",
  // Shown on the privacy page. Replace with the synagogue's contact address.
  contactEmail: "office@example.org",
  themeColor: "#1e3a5f",
  // Replace these files in /public with the real logo and building render.
  logo: "/logo.svg",
  backgroundImage: "/building-plan.svg",
  // Shabbat / holiday times (calculated automatically, no API).
  zmanim: {
    // Where sunset/nightfall are calculated (Kiryat Gat).
    latitude: 31.61,
    longitude: 34.7642,
    cityLabel: { he: "קריית גת", en: "Kiryat Gat" },
    // Minutes before sunset for candle lighting (Jerusalem custom 40, most of Israel 20).
    candleLightingMins: 20,
    // Havdalah: 0 = nightfall (stars, 8.5°). Or a fixed number of minutes after sunset, e.g. 72.
    havdalahMins: 0,
    // true = Israel holiday schedule (one day Yom Tov, Israeli parasha).
    israel: true,
  },
} as const;

export const LOCALES = ["he", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "he";

export function isLocale(value: string | undefined): value is Locale {
  return !!value && (LOCALES as readonly string[]).includes(value);
}

export const CATEGORIES = ["prayer", "shiur", "event", "holiday", "youth", "general"] as const;
export type Category = (typeof CATEGORIES)[number];

// Tailwind classes per category (dot + chip colors).
export const CATEGORY_STYLE: Record<Category, { dot: string; chip: string }> = {
  prayer: { dot: "bg-sky-600", chip: "bg-sky-100 text-sky-900 dark:bg-sky-900/50 dark:text-sky-100" },
  shiur: { dot: "bg-emerald-600", chip: "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-100" },
  event: { dot: "bg-amber-500", chip: "bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-100" },
  holiday: { dot: "bg-rose-600", chip: "bg-rose-100 text-rose-900 dark:bg-rose-900/50 dark:text-rose-100" },
  youth: { dot: "bg-violet-600", chip: "bg-violet-100 text-violet-900 dark:bg-violet-900/50 dark:text-violet-100" },
  general: { dot: "bg-slate-500", chip: "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100" },
};

export function categoryOf(value: string): Category {
  return (CATEGORIES as readonly string[]).includes(value) ? (value as Category) : "general";
}
