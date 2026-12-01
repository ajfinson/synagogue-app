import type { EventFormValues } from "@/components/admin/event-form";
import type { EventRow } from "./events";
import { parseRule } from "./events";
import { dateKey, toWall, wallDateKey, wallTime } from "./time";

export function emptyFormValues(tz: string): EventFormValues {
  return {
    title: "",
    description: "",
    location: "",
    date: dateKey(new Date(), tz),
    endDate: "",
    startTime: "19:00",
    endTime: "20:00",
    allDay: false,
    category: "event",
    freq: "",
    byday: [],
    until: "",
    exdates: [],
    published: true,
  };
}

export function eventToFormValues(ev: EventRow, tz: string): EventFormValues {
  const s = toWall(new Date(ev.starts_at), tz);
  const e = toWall(new Date(ev.ends_at), tz);
  const rule = parseRule(ev.rrule);
  return {
    id: ev.id,
    title: ev.title,
    description: ev.description ?? "",
    location: ev.location ?? "",
    date: wallDateKey(s),
    endDate: wallDateKey(e),
    startTime: wallTime(s),
    endTime: wallTime(e),
    allDay: ev.all_day,
    category: ev.category,
    freq: rule?.freq ?? "",
    byday: rule?.byday ?? [],
    until: rule?.until ?? "",
    exdates: ev.exdates ?? [],
    published: ev.published,
  };
}
