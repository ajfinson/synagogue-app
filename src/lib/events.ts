// Shared event types + recurrence expansion. Safe for client and server.
import { RRule } from "rrule";
import { addDays, dateKey, fromWall, toWall, wallDateKey } from "./time";

export type EventRow = {
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  starts_at: string; // ISO instant
  ends_at: string; // ISO instant (for all-day: local midnight of the last day)
  all_day: boolean;
  category: string;
  rrule: string | null; // e.g. "FREQ=WEEKLY;BYDAY=FR"
  exdates: string[]; // local "YYYY-MM-DD"
  published: boolean;
};

export type Occurrence = {
  key: string;
  event: EventRow;
  start: Date; // real instant
  end: Date; // real instant
  startWall: Date;
  endWall: Date;
  dayKey: string; // local YYYY-MM-DD of the start
};

export const WEEKDAY_CODES = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"] as const;

/** Expand events into concrete occurrences overlapping [from, to). */
export function expandEvents(events: EventRow[], from: Date, to: Date, tz: string): Occurrence[] {
  const fromW = toWall(from, tz);
  const toW = toWall(to, tz);
  const out: Occurrence[] = [];

  for (const ev of events) {
    const startWall = toWall(new Date(ev.starts_at), tz);
    const endWall = toWall(new Date(ev.ends_at), tz);
    const duration = Math.max(0, endWall.getTime() - startWall.getTime());
    // All-day "end" is the start of the last day; treat the whole day as covered.
    const coverage = ev.all_day ? duration + 86_400_000 : duration;

    let starts: Date[];
    if (ev.rrule) {
      try {
        const opts = RRule.parseString(ev.rrule);
        const rule = new RRule({ ...opts, dtstart: startWall, tzid: undefined });
        starts = rule.between(new Date(fromW.getTime() - coverage), toW, true);
      } catch {
        starts = [startWall];
      }
    } else {
      starts = [startWall];
    }

    const skip = new Set(ev.exdates ?? []);
    for (const s of starts) {
      const e = new Date(s.getTime() + duration);
      if (s.getTime() >= toW.getTime()) continue;
      if (s.getTime() + coverage <= fromW.getTime()) continue;
      const dk = wallDateKey(s);
      if (skip.has(dk)) continue;
      out.push({
        key: `${ev.id}:${dk}`,
        event: ev,
        start: fromWall(s, tz),
        end: fromWall(e, tz),
        startWall: s,
        endWall: e,
        dayKey: dk,
      });
    }
  }

  return out.sort(
    (a, b) =>
      a.startWall.getTime() - b.startWall.getTime() ||
      Number(b.event.all_day) - Number(a.event.all_day) ||
      a.event.title.localeCompare(b.event.title),
  );
}

/** Every local day key an occurrence covers (multi-day all-day events). */
export function occurrenceDays(o: Occurrence): string[] {
  if (!o.event.all_day) return [o.dayKey];
  const days: string[] = [];
  for (let d = o.startWall; d.getTime() <= o.endWall.getTime() && days.length < 60; d = addDays(d, 1)) {
    days.push(wallDateKey(d));
  }
  return days;
}

export type ParsedRule = {
  freq: "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";
  byday: string[];
  until: string | null; // YYYY-MM-DD
};

export function parseRule(rrule: string | null): ParsedRule | null {
  if (!rrule) return null;
  const parts = Object.fromEntries(
    rrule.split(";").map((p) => {
      const [k, v] = p.split("=");
      return [k.toUpperCase(), v ?? ""];
    }),
  );
  const freq = parts.FREQ as ParsedRule["freq"];
  if (!["DAILY", "WEEKLY", "MONTHLY", "YEARLY"].includes(freq)) return null;
  const until = parts.UNTIL
    ? `${parts.UNTIL.slice(0, 4)}-${parts.UNTIL.slice(4, 6)}-${parts.UNTIL.slice(6, 8)}`
    : null;
  return { freq, byday: parts.BYDAY ? parts.BYDAY.split(",") : [], until };
}

export function buildRule(rule: ParsedRule | null): string | null {
  if (!rule) return null;
  const parts = [`FREQ=${rule.freq}`];
  if (rule.freq === "WEEKLY" && rule.byday.length) {
    const valid = WEEKDAY_CODES.filter((c) => rule.byday.includes(c));
    if (valid.length) parts.push(`BYDAY=${valid.join(",")}`);
  }
  // UNTIL is expressed on the wall clock (end of that local day).
  if (rule.until) parts.push(`UNTIL=${rule.until.replaceAll("-", "")}T235959Z`);
  return parts.join(";");
}

/** Human description, e.g. "Every week · Fri" */
export function describeRule(
  rrule: string | null,
  labels: Record<string, string>,
  weekdays: string[],
  formatDate: (key: string) => string,
  untilWord: string,
): string | null {
  const r = parseRule(rrule);
  if (!r) return null;
  let s = labels[r.freq] ?? r.freq;
  if (r.freq === "WEEKLY" && r.byday.length) {
    s += ` · ${r.byday.map((c) => weekdays[WEEKDAY_CODES.indexOf(c as (typeof WEEKDAY_CODES)[number])]).join(", ")}`;
  }
  if (r.until) s += ` · ${untilWord} ${formatDate(r.until)}`;
  return s;
}

export function todayKey(tz: string) {
  return dateKey(new Date(), tz);
}
