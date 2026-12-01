// "Add to calendar" helpers: Google Calendar template links and iCalendar (.ics).
import type { EventRow, Occurrence } from "./events";
import { addDays, compactWall, toWall } from "./time";

type Range = { startWall: Date; endWall: Date };

function googleDates(ev: EventRow, r: Range) {
  if (ev.all_day) {
    // Google's all-day end date is exclusive.
    return `${compactWall(r.startWall, true)}/${compactWall(addDays(r.endWall, 1), true)}`;
  }
  return `${compactWall(r.startWall)}/${compactWall(r.endWall)}`;
}

function googleUrl(ev: EventRow, r: Range, tz: string, recur?: string) {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: ev.title,
    dates: googleDates(ev, r),
    ctz: tz,
  });
  if (ev.description) params.set("details", ev.description);
  if (ev.location) params.set("location", ev.location);
  if (recur) params.set("recur", `RRULE:${recur}`);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** Link that adds just this one date. */
export function googleOccurrenceUrl(o: Occurrence, tz: string) {
  return googleUrl(o.event, o, tz);
}

/** Link that adds the whole recurring series. */
export function googleSeriesUrl(ev: EventRow, tz: string) {
  const range = {
    startWall: toWall(new Date(ev.starts_at), tz),
    endWall: toWall(new Date(ev.ends_at), tz),
  };
  return googleUrl(ev, range, tz, ev.rrule ?? undefined);
}

/** Google "subscribe to this calendar" link for a public .ics feed. */
export function googleSubscribeUrl(feedUrl: string) {
  const webcal = feedUrl.replace(/^https?:\/\//, "webcal://");
  return `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`;
}

// ---------------------------------------------------------------------------
// iCalendar
// ---------------------------------------------------------------------------

function esc(text: string) {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

function fold(line: string) {
  // RFC 5545: lines should be <= 75 octets; continuation lines start with a space.
  const chunks: string[] = [];
  let current = "";
  let bytes = 0;
  for (const ch of line) {
    const b = new TextEncoder().encode(ch).length;
    if (bytes + b > 73) {
      chunks.push(current);
      current = " ";
      bytes = 1;
    }
    current += ch;
    bytes += b;
  }
  chunks.push(current);
  return chunks.join("\r\n");
}

function utcStamp(d: Date) {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function vevent(ev: EventRow, r: Range, tz: string, opts: { recurring: boolean; uidSuffix?: string }) {
  const lines = ["BEGIN:VEVENT", `UID:${ev.id}${opts.uidSuffix ?? ""}@synagogue-app`, `DTSTAMP:${utcStamp(new Date())}`];
  if (ev.all_day) {
    lines.push(`DTSTART;VALUE=DATE:${compactWall(r.startWall, true)}`);
    lines.push(`DTEND;VALUE=DATE:${compactWall(addDays(r.endWall, 1), true)}`);
  } else {
    lines.push(`DTSTART;TZID=${tz}:${compactWall(r.startWall)}`);
    lines.push(`DTEND;TZID=${tz}:${compactWall(r.endWall)}`);
  }
  if (opts.recurring && ev.rrule) {
    lines.push(`RRULE:${ev.rrule}`);
    const time = ev.all_day ? "" : compactWall(r.startWall).slice(8); // "THHMMSS"
    for (const d of ev.exdates ?? []) {
      const day = d.replaceAll("-", "");
      lines.push(ev.all_day ? `EXDATE;VALUE=DATE:${day}` : `EXDATE;TZID=${tz}:${day}${time}`);
    }
  }
  lines.push(`SUMMARY:${esc(ev.title)}`);
  if (ev.description) lines.push(`DESCRIPTION:${esc(ev.description)}`);
  if (ev.location) lines.push(`LOCATION:${esc(ev.location)}`);
  lines.push("END:VEVENT");
  return lines;
}

function wrap(name: string, events: string[][]) {
  return (
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Synagogue App//EN",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      `X-WR-CALNAME:${esc(name)}`,
      ...events.flat(),
      "END:VCALENDAR",
    ]
      .map(fold)
      .join("\r\n") + "\r\n"
  );
}

/** Full feed for calendar subscriptions. */
export function buildFeed(events: EventRow[], tz: string, name: string) {
  return wrap(
    name,
    events.map((ev) =>
      vevent(
        ev,
        { startWall: toWall(new Date(ev.starts_at), tz), endWall: toWall(new Date(ev.ends_at), tz) },
        tz,
        { recurring: true },
      ),
    ),
  );
}

/** Single-occurrence file for the "download .ics" button. */
export function buildOccurrenceIcs(o: Occurrence, tz: string, name: string) {
  return wrap(name, [vevent(o.event, o, tz, { recurring: false, uidSuffix: `-${o.dayKey}` })]);
}
