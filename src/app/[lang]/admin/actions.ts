"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { CATEGORIES, isLocale, type Locale } from "@/lib/config";
import { EVENTS_TAG } from "@/lib/data";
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
// Sign-in with an emailed one-time code (works inside the installed PWA).
// ---------------------------------------------------------------------------
export type LoginState = { step: "email" | "code"; email?: string; message?: string; error?: string };

export async function loginAction(prev: LoginState, fd: FormData): Promise<LoginState> {
  const d = getDictionary(localeOf(fd));
  const supabase = await createSessionClient();
  const email = str(fd, "email").toLowerCase();

  if (str(fd, "intent") === "send") {
    if (!EMAIL_RE.test(email)) return { step: "email", error: d.admin.errorGeneric };
    const { data: allowed } = await supabase.rpc("is_admin_email", { p_email: email });
    if (allowed) {
      const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
      if (error) {
        console.error("signInWithOtp", error.message);
        return { step: "email", email, error: d.admin.errorGeneric };
      }
    }
    // Same response either way so the form doesn't reveal who is an admin.
    return { step: "code", email, message: d.admin.codeSent };
  }

  if (str(fd, "intent") === "verify") {
    const token = str(fd, "code").replace(/\s/g, "");
    const { error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
    if (error) return { step: "code", email, error: d.admin.badCode };
    redirect(`/${localeOf(fd)}/admin`);
  }

  return prev;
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
