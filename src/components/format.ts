"use client";
import { useSyncExternalStore } from "react";
import type { Locale } from "@/lib/config";
import { intlLocale } from "@/lib/i18n";

// Wall dates hold local time in their UTC fields, so always format with timeZone "UTC".
export function makeFormatters(locale: Locale) {
  const loc = intlLocale(locale);
  const dayLong = new Intl.DateTimeFormat(loc, { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
  const dayFull = new Intl.DateTimeFormat(loc, {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const monthYear = new Intl.DateTimeFormat(loc, { timeZone: "UTC", month: "long", year: "numeric" });
  const dateShort = new Intl.DateTimeFormat(loc, { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" });
  const time = new Intl.DateTimeFormat(loc, { timeZone: "UTC", hour: "numeric", minute: "2-digit" });
  const hebrew = new Intl.DateTimeFormat(locale === "he" ? "he-u-ca-hebrew" : "en-u-ca-hebrew", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
  });
  return {
    dayLong: (w: Date) => dayLong.format(w),
    dayFull: (w: Date) => dayFull.format(w),
    monthYear: (w: Date) => monthYear.format(w),
    dateShort: (w: Date) => dateShort.format(w),
    time: (w: Date) => time.format(w),
    hebrew: (w: Date) => hebrew.format(w),
  };
}

let clientNow: number | null = null;
const getNow = () => (clientNow ??= Date.now());
const noopSubscribe = () => () => {};

/** Current time on the client, null during server render / prerender. */
export function useNow(): number | null {
  return useSyncExternalStore(noopSubscribe, getNow, () => null);
}
