"use server";

import { updateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { CATEGORIES, isLocale, type Locale } from "@/lib/config";
import { ANNOUNCEMENTS_TAG, EVENTS_TAG } from "@/lib/data";
import { WEEKDAY_CODES, buildRule, type ParsedRule } from "@/lib/events";
import { getDictionary } from "@/lib/i18n";
import { createSessionClient } from "@/lib/supabase/server";
import { addDays, fromWall, parseWall } from "@/lib/time";
import { SITE } from "@/lib/config";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function str(fd: FormData, key: string) {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
}

function localeOf(fd: FormData): Locale {
  const l = str(fd, "lang");
  return isLocale(l) ? l : "he";
}

// ---------------------------------------------------------------------------
// Sign in with Google. Whether the account may manage the calendar is decided
// afterwards by the admins table (see getAdminSession / RLS).
// ---------------------------------------------------------------------------
export async function signInWithGoogle(fd: FormData) {
  const locale = localeOf(fd);
  const h = await headers();
  const origin = h.get("origin") ?? `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(`/${locale}/admin`)}`,
      queryParams: { prompt: "select_account" },
    },
  });
  if (error || !data.url) {
    console.error("signInWithOAuth", error?.message);
    redirect(`/${locale}/admin?error=signin`);
  }
  redirect(data.url);
}

export async function signOut(fd: FormData) {
  const supabase = await createSessionClient();
  await supabase.auth.signOut();
  redirect(`/${localeOf(fd)}/admin`);
}

// ---------------------------------------------------------------------------
// Events
// ---------------------------------------------------------------------------
export type SaveState = { error?: string };

export async function saveEvent(_prev: SaveState, fd: FormData): Promise<SaveState> {
  const locale = localeOf(fd);
  const d = getDictionary(locale);
  const { supabase } = await requireAdmin();
  const tz = SITE.timeZone;

  const id = str(fd, "id");
  const title = str(fd, "title");
  const date = str(fd, "date");
  const allDay = fd.get("all_day") === "on";
  if (!title || !DATE_RE.test(date)) return { error: d.admin.errorGeneric };

  let startsAt: Date;
  let endsAt: Date;
  if (allDay) {
    const endDate = DATE_RE.test(str(fd, "end_date")) ? str(fd, "end_date") : date;
    startsAt = fromWall(parseWall(date), tz);
    endsAt = fromWall(parseWall(endDate < date ? date : endDate), tz);
  } else {
    const startTime = TIME_RE.test(str(fd, "start_time")) ? str(fd, "start_time") : "09:00";
    const startWall = parseWall(date, startTime);
    let endWall = TIME_RE.test(str(fd, "end_time"))
      ? parseWall(date, str(fd, "end_time"))
      : new Date(startWall.getTime() + 3_600_000);
    if (endWall < startWall) endWall = addDays(endWall, 1); // ends after midnight
    startsAt = fromWall(startWall, tz);
    endsAt = fromWall(endWall, tz);
  }

  const freq = str(fd, "freq");
  let rule: ParsedRule | null = null;
  if (["DAILY", "WEEKLY", "MONTHLY", "YEARLY"].includes(freq)) {
    const byday = fd.getAll("byday").filter((v): v is string => (WEEKDAY_CODES as readonly unknown[]).includes(v));
    const until = str(fd, "until");
    rule = {
      freq: freq as ParsedRule["freq"],
      byday: freq === "WEEKLY" && !byday.length ? [WEEKDAY_CODES[parseWall(date).getUTCDay()]] : byday,
      until: DATE_RE.test(until) && until >= date ? until : null,
    };
  }

  let exdates: string[] = [];
  try {
    const parsed = JSON.parse(str(fd, "exdates") || "[]");
    if (Array.isArray(parsed)) exdates = parsed.filter((x) => typeof x === "string" && DATE_RE.test(x));
  } catch {}

  const category = str(fd, "category");
  const row = {
    title,
    description: str(fd, "description") || null,
    location: str(fd, "location") || null,
    starts_at: startsAt.toISOString(),
    ends_at: endsAt.toISOString(),
    all_day: allDay,
    category: (CATEGORIES as readonly string[]).includes(category) ? category : "general",
    rrule: buildRule(rule),
    exdates: rule ? [...new Set(exdates)].sort() : [],
    published: fd.get("published") === "on",
  };

  const { error } = id
    ? await supabase.from("events").update(row).eq("id", id)
    : await supabase.from("events").insert(row);
  if (error) {
    console.error("saveEvent", error.message);
    return { error: d.admin.errorGeneric };
  }

  updateTag(EVENTS_TAG);
  redirect(`/${locale}/admin`);
}

export async function deleteEvent(fd: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(fd, "id");
  if (id) {
    const { error } = await supabase.from("events").delete().eq("id", id);
    if (error) console.error("deleteEvent", error.message);
  }
  updateTag(EVENTS_TAG);
  redirect(`/${localeOf(fd)}/admin`);
}

// ---------------------------------------------------------------------------
// Announcements
// ---------------------------------------------------------------------------
export async function saveAnnouncement(fd: FormData) {
  const locale = localeOf(fd);
  const { supabase } = await requireAdmin();
  const id = str(fd, "id");
  const title = str(fd, "title");
  const expires = str(fd, "expires_on");
  const back = id ? `/${locale}/admin/announcements/${id}` : `/${locale}/admin/announcements/new`;
  if (!title) redirect(`${back}?error=1`);

  const row = {
    title,
    body: str(fd, "body") || null,
    pinned: fd.get("pinned") === "on",
    expires_on: DATE_RE.test(expires) ? expires : null,
    published: fd.get("published") === "on",
  };
  const { error } = id
    ? await supabase.from("announcements").update(row).eq("id", id)
    : await supabase.from("announcements").insert(row);
  if (error) {
    console.error("saveAnnouncement", error.message);
    redirect(`${back}?error=1`);
  }
  updateTag(ANNOUNCEMENTS_TAG);
  redirect(`/${locale}/admin`);
}

export async function deleteAnnouncement(fd: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(fd, "id");
  if (id) {
    const { error } = await supabase.from("announcements").delete().eq("id", id);
    if (error) console.error("deleteAnnouncement", error.message);
  }
  updateTag(ANNOUNCEMENTS_TAG);
  redirect(`/${localeOf(fd)}/admin`);
}

// ---------------------------------------------------------------------------
// Admins
// ---------------------------------------------------------------------------
export async function addAdmin(fd: FormData) {
  const { supabase, email: me } = await requireAdmin();
  const email = str(fd, "email").toLowerCase();
  if (EMAIL_RE.test(email)) {
    const { error } = await supabase.from("admins").upsert({ email, added_by: me }, { onConflict: "email", ignoreDuplicates: true });
    if (error) console.error("addAdmin", error.message);
  }
  redirect(`/${localeOf(fd)}/admin`);
}

export async function removeAdmin(fd: FormData) {
  const { supabase, email: me } = await requireAdmin();
  const email = str(fd, "email").toLowerCase();
  if (email && email !== me) {
    const { error } = await supabase.from("admins").delete().eq("email", email);
    if (error) console.error("removeAdmin", error.message);
  }
  redirect(`/${localeOf(fd)}/admin`);
}
