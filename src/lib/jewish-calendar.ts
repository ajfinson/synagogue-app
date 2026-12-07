import "server-only";
import { flags, HebrewCalendar, Location, type Event } from "@hebcal/core";
import { cacheLife } from "next/cache";
import { SITE, type Locale } from "./config";
import type { EventRow } from "./events";
import { fromWall, parseWall } from "./time";

/** One Shabbat or Yom Tov: from candle lighting to havdalah. */
export type ShabbatWindow = {
  candles: string; // ISO instant
  havdalah: string; // ISO instant
  names: string[]; // parasha, holiday names
  holiday: boolean; // includes a Yom Tov
};

// Things shown on the calendar as all-day "holiday" items.
const CALENDAR_FLAGS =
  flags.CHAG |
  flags.EREV |
  flags.CHOL_HAMOED |
  flags.MINOR_HOLIDAY |
  flags.MAJOR_FAST |
  flags.MINOR_FAST |
  flags.ROSH_CHODESH |
  flags.MODERN_HOLIDAY |
  flags.SPECIAL_SHABBAT;

const z = SITE.zmanim;

function events(start: Date, end: Date): Event[] {
  return HebrewCalendar.calendar({
    start,
    end,
    location: new Location(z.latitude, z.longitude, z.israel, SITE.timeZone, z.cityLabel.en),
    candlelighting: true,
    candleLightingMins: z.candleLightingMins,
    ...(z.havdalahMins > 0 ? { havdalahMins: z.havdalahMins } : {}),
    sedrot: true,
    il: z.israel,
  });
}

const renderLocale = (locale: Locale) => (locale === "he" ? "he-x-NoNikud" : "en");

function dayKey(ev: Event) {
  const g = ev.getDate().greg();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${g.getFullYear()}-${p(g.getMonth() + 1)}-${p(g.getDate())}`;
}

function timeOf(ev: Event): Date | undefined {
  return (ev as Event & { eventTime?: Date }).eventTime;
}

/** Holidays, fasts and Rosh Chodesh as all-day calendar items (last 2 months → next 18). */
export async function getHolidayEvents(locale: Locale): Promise<EventRow[]> {
  "use cache";
  cacheLife("days");

  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - 2, 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 18, 1);
  const out: EventRow[] = [];
  const seen = new Set<string>();

  for (const ev of events(start, end)) {
    const mask = ev.getFlags();
    if (!(mask & CALENDAR_FLAGS)) continue;
    // Skip candle-lighting / havdalah / fast start-end times; keep Chanukah nights.
    if (timeOf(ev) && !(mask & flags.CHANUKAH_CANDLES)) continue;
    const key = dayKey(ev);
    const title = ev.render(renderLocale(locale));
    const id = `hebcal-${key}-${ev.getDesc().replace(/[^a-z0-9]+/gi, "-").toLowerCase()}`;
    if (seen.has(id)) continue;
    seen.add(id);
    const at = fromWall(parseWall(key), SITE.timeZone).toISOString();
    out.push({
      id,
      title,
      description: null,
      location: null,
      starts_at: at,
      ends_at: at,
      all_day: true,
      category: "holiday",
      rrule: null,
      exdates: [],
      published: true,
    });
  }
  return out;
}

/** The next few Shabbatot / Yamim Tovim (starting yesterday, so the current one is included). */
export async function getShabbatWindows(locale: Locale): Promise<ShabbatWindow[]> {
  "use cache";
  cacheLife("hours");

  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 2);
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 30);
  const list = events(start, end);
  const windows: ShabbatWindow[] = [];
  let open: { candles: Date; fromKey: string } | null = null;

  for (const ev of list) {
    const t = timeOf(ev);
    if (!t) continue;
    const desc = ev.getDesc();
    if (desc === "Candle lighting" && !open) {
      open = { candles: t, fromKey: dayKey(ev) };
    } else if (desc === "Havdalah" && open) {
      const toKey = dayKey(ev);
      const inside = list.filter((e) => {
        const k = dayKey(e);
        return k > open!.fromKey && k <= toKey && !timeOf(e);
      });
      const pick = (mask: number) =>
        inside.filter((e) => e.getFlags() & mask).map((e) => e.render(renderLocale(locale)));
      const chag = pick(flags.CHAG);
      windows.push({
        candles: open.candles.toISOString(),
        havdalah: t.toISOString(),
        names: [...pick(flags.PARSHA_HASHAVUA), ...chag, ...pick(flags.SPECIAL_SHABBAT)],
        holiday: chag.length > 0,
      });
      open = null;
    }
  }
  return windows;
}
