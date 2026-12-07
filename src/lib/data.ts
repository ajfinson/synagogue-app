import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { SITE } from "./config";
import type { EventRow } from "./events";
import { supabaseConfigured } from "./supabase/env";
import { createPublicClient } from "./supabase/server";
import { addDays, dateKey, fromWall, parseWall } from "./time";

export const EVENTS_TAG = "events";

const COLUMNS = "id,title,description,location,starts_at,ends_at,all_day,category,rrule,exdates,published";

/** All published events (public). Cached; admin edits call updateTag(EVENTS_TAG). */
export async function getPublishedEvents(): Promise<{ events: EventRow[]; demo: boolean }> {
  "use cache";
  cacheLife("hours");
  cacheTag(EVENTS_TAG);

  if (!supabaseConfigured) return { events: demoEvents(), demo: true };

  const { data, error } = await createPublicClient()
    .from("events")
    .select(COLUMNS)
    .eq("published", true)
    .order("starts_at");
  if (error) {
    console.error("Failed to load events", error.message);
    return { events: [], demo: false };
  }
  return { events: (data ?? []) as EventRow[], demo: false };
}

export const EVENT_COLUMNS = COLUMNS;

// ---------------------------------------------------------------------------
// Announcements
// ---------------------------------------------------------------------------
export const ANNOUNCEMENTS_TAG = "announcements";
export const ANNOUNCEMENT_COLUMNS = "id,title,body,pinned,expires_on,published,created_at";

export type Announcement = {
  id: string;
  title: string;
  body: string | null;
  pinned: boolean;
  expires_on: string | null; // local YYYY-MM-DD, last day shown
  published: boolean;
  created_at: string;
};

/** Published, not-yet-expired announcements: pinned first, then newest. */
export async function getAnnouncements(): Promise<Announcement[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(ANNOUNCEMENTS_TAG);

  if (!supabaseConfigured) return [];
  const today = dateKey(new Date(), SITE.timeZone);
  const { data, error } = await createPublicClient()
    .from("announcements")
    .select(ANNOUNCEMENT_COLUMNS)
    .eq("published", true)
    .or(`expires_on.is.null,expires_on.gte.${today}`)
    .order("pinned", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(10);
  if (error) {
    console.error("Failed to load announcements", error.message);
    return [];
  }
  return (data ?? []) as Announcement[];
}

/** Sample events so the UI can be previewed before Supabase is connected. */
function demoEvents(): EventRow[] {
  const tz = SITE.timeZone;
  const today = parseWall(dateKey(new Date(), tz));
  // Find this week's Friday (5) and Saturday (6).
  const dow = today.getUTCDay();
  const friday = addDays(today, (5 - dow + 7) % 7);
  const at = (day: Date, time: string) => fromWall(parseWall(dateKeyOf(day), time), tz).toISOString();
  const base = { description: null, location: null, exdates: [], published: true, all_day: false, rrule: null };

  return [
    {
      ...base,
      id: "demo-kabbalat-shabbat",
      title: "קבלת שבת ומעריב · Kabbalat Shabbat",
      starts_at: at(friday, "18:15"),
      ends_at: at(friday, "19:15"),
      category: "prayer",
      rrule: "FREQ=WEEKLY;BYDAY=FR",
    },
    {
      ...base,
      id: "demo-shacharit",
      title: "שחרית שבת · Shabbat Shacharit",
      starts_at: at(addDays(friday, 1), "08:30"),
      ends_at: at(addDays(friday, 1), "11:00"),
      category: "prayer",
      rrule: "FREQ=WEEKLY;BYDAY=SA",
    },
    {
      ...base,
      id: "demo-daf-yomi",
      title: "דף יומי · Daf Yomi",
      description: "Daily Talmud class before Shacharit.",
      starts_at: at(today, "06:00"),
      ends_at: at(today, "06:45"),
      category: "shiur",
      rrule: "FREQ=WEEKLY;BYDAY=SU,MO,TU,WE,TH",
    },
    {
      ...base,
      id: "demo-building-evening",
      title: "ערב התרמה לבניין החדש · Building Fund Evening",
      description: "Presentation of the plans for our new building, followed by dessert.",
      location: "Main hall",
      starts_at: at(addDays(today, 9), "20:00"),
      ends_at: at(addDays(today, 9), "22:00"),
      category: "event",
    },
    {
      ...base,
      id: "demo-youth-trip",
      title: "טיול נוער · Youth Trip",
      all_day: true,
      starts_at: at(addDays(today, 16), "00:00"),
      ends_at: at(addDays(today, 17), "00:00"),
      category: "youth",
    },
  ];
}

function dateKeyOf(wall: Date) {
  return wall.toISOString().slice(0, 10);
}
