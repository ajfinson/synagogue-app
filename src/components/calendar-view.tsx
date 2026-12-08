"use client";

import { useMemo, useState } from "react";
import { CATEGORIES, CATEGORY_STYLE, categoryOf, type Locale } from "@/lib/config";
import { expandEvents, occurrenceDays, type EventRow, type Occurrence } from "@/lib/events";
import { getDictionary } from "@/lib/i18n";
import { addDays, dateKey, fromWall, parseWall, wallDateKey } from "@/lib/time";
import { EventSheet } from "./event-sheet";
import { makeFormatters, useNow } from "./format";

type Props = { events: EventRow[]; locale: Locale; tz: string };

export function CalendarView({ events, locale, tz }: Props) {
  const d = getDictionary(locale);
  const f = useMemo(() => makeFormatters(locale), [locale]);
  const now = useNow();
  const [view, setView] = useState<"upcoming" | "month">("upcoming");
  const [selected, setSelected] = useState<Occurrence | null>(null);

  return (
    <section className="card overflow-hidden">
      <div className="flex items-center gap-2 border-b border-border p-3">
        <div role="tablist" className="flex rounded-xl bg-surface-2 p-1">
          {(["upcoming", "month"] as const).map((v) => (
            <button
              key={v}
              role="tab"
              aria-selected={view === v}
              onClick={() => setView(v)}
              className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition ${
                view === v ? "bg-accent text-accent-fg shadow" : "text-muted hover:text-text"
              }`}
            >
              {d[v]}
            </button>
          ))}
        </div>
      </div>

      {now === null ? (
        <Skeleton />
      ) : view === "upcoming" ? (
        <Upcoming events={events} tz={tz} now={now} locale={locale} f={f} onSelect={setSelected} />
      ) : (
        <MonthGrid events={events} tz={tz} now={now} locale={locale} f={f} onSelect={setSelected} />
      )}

      <EventSheet occurrence={selected} locale={locale} tz={tz} onClose={() => setSelected(null)} />
    </section>
  );
}

type ViewProps = {
  events: EventRow[];
  tz: string;
  now: number;
  locale: Locale;
  f: ReturnType<typeof makeFormatters>;
  onSelect: (o: Occurrence) => void;
};

function Upcoming({ events, tz, now, locale, f, onSelect }: ViewProps) {
  const d = getDictionary(locale);
  const [days, setDays] = useState(45);
  const todayWall = parseWall(dateKey(new Date(now), tz));
  const todayKey = wallDateKey(todayWall);

  const groups = useMemo(() => {
    const from = fromWall(todayWall, tz);
    const to = fromWall(addDays(todayWall, days), tz);
    const map = new Map<string, Occurrence[]>();
    for (const o of expandEvents(events, from, to, tz)) {
      // Ongoing multi-day events that started earlier show under today.
      const key = o.dayKey < todayKey ? todayKey : o.dayKey;
      map.set(key, [...(map.get(key) ?? []), o]);
    }
    return [...map.entries()];
    // todayWall is derived from now; days/events/tz drive recomputation
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events, tz, now, days, todayKey]);

  if (!groups.length) {
    return (
      <div className="p-8 text-center text-muted">
        <p>{d.noEvents}</p>
        <button className="btn-ghost mt-4" onClick={() => setDays((n) => n + 90)}>
          {d.showMore}
        </button>
      </div>
    );
  }

  return (
    <div>
      <ol className="divide-y divide-border">
        {groups.map(([key, list]) => {
          const wall = parseWall(key);
          return (
            <li key={key} className="px-4 py-3">
              <h3 className="mb-2 flex items-baseline justify-between gap-2 text-sm">
                <span className="font-bold text-text">
                  {key === todayKey ? `${d.today} · ` : ""}
                  {f.dayLong(wall)}
                </span>
                <span className="text-xs text-muted">{f.hebrew(wall)}</span>
              </h3>
              <ul className="space-y-2">
                {list.map((o) => (
                  <li key={o.key}>
                    <EventRowButton o={o} locale={locale} f={f} onSelect={onSelect} />
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ol>
      <div className="p-4 text-center">
        <button className="btn-ghost" onClick={() => setDays((n) => n + 60)}>
          {d.showMore}
        </button>
      </div>
    </div>
  );
}

function EventRowButton({
  o,
  locale,
  f,
  onSelect,
}: {
  o: Occurrence;
  locale: Locale;
  f: ReturnType<typeof makeFormatters>;
  onSelect: (o: Occurrence) => void;
}) {
  const d = getDictionary(locale);
  const cat = categoryOf(o.event.category);
  return (
    <button
      onClick={() => onSelect(o)}
      className="flex w-full items-center gap-3 rounded-xl border border-border bg-surface-2/60 p-3 text-start transition hover:border-accent/50 hover:bg-accent-soft"
    >
      <span className="w-16 shrink-0 text-sm font-semibold tabular-nums text-accent">
        {o.event.all_day ? d.allDay : f.time(o.startWall)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{o.event.title}</span>
        {o.event.location && <span className="block truncate text-xs text-muted">{o.event.location}</span>}
      </span>
      <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${CATEGORY_STYLE[cat].chip}`}>
        {d.categories[cat]}
      </span>
    </button>
  );
}

function MonthGrid({ events, tz, now, locale, f, onSelect }: ViewProps) {
  const d = getDictionary(locale);
  const todayKey = dateKey(new Date(now), tz);
  const [cursor, setCursor] = useState(() => todayKey.slice(0, 7)); // "YYYY-MM"
  const [picked, setPicked] = useState<string>(todayKey);

  const first = parseWall(`${cursor}-01`);
  const year = first.getUTCFullYear();
  const month = first.getUTCMonth();
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const lead = first.getUTCDay();

  const byDay = useMemo(() => {
    const from = fromWall(first, tz);
    const to = fromWall(addDays(first, daysInMonth), tz);
    const map = new Map<string, Occurrence[]>();
    for (const o of expandEvents(events, from, to, tz)) {
      for (const k of occurrenceDays(o)) map.set(k, [...(map.get(k) ?? []), o]);
    }
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events, tz, cursor]);

  const move = (delta: number) => {
    const next = new Date(Date.UTC(year, month + delta, 1));
    const key = wallDateKey(next).slice(0, 7);
    setCursor(key);
    setPicked(todayKey.startsWith(key) ? todayKey : `${key}-01`);
  };

  const cells: (string | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => wallDateKey(addDays(first, i))),
  ];
  const pickedList = byDay.get(picked) ?? [];
  const rtl = locale === "he";

  // Only the categories actually shown this month, in the canonical order,
  // so the dot colours in the grid have a key.
  const shown = new Set<string>();
  for (const list of byDay.values()) for (const o of list) shown.add(categoryOf(o.event.category));
  const legend = CATEGORIES.filter((c) => shown.has(c));

  return (
    <div className="p-3">
      <div className="mb-3 flex items-center justify-between">
        <button className="btn-ghost px-3" onClick={() => move(-1)} aria-label={d.prev}>
          {rtl ? "›" : "‹"}
        </button>
        <div className="text-center">
          <p className="font-bold">{f.monthYear(first)}</p>
          <button
            className="text-xs text-accent underline-offset-2 hover:underline"
            onClick={() => {
              setCursor(todayKey.slice(0, 7));
              setPicked(todayKey);
            }}
          >
            {d.today}
          </button>
        </div>
        <button className="btn-ghost px-3" onClick={() => move(1)} aria-label={d.next}>
          {rtl ? "‹" : "›"}
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-muted">
        {d.weekdaysShort.map((w) => (
          <div key={w} className="py-1">
            {w}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((key, i) => {
          if (!key) return <div key={`b${i}`} />;
          const list = byDay.get(key) ?? [];
          const isToday = key === todayKey;
          const isPicked = key === picked;
          return (
            <button
              key={key}
              onClick={() => setPicked(key)}
              aria-pressed={isPicked}
              className={`flex aspect-square flex-col items-center justify-start rounded-lg p-1 text-sm transition sm:aspect-auto sm:min-h-16 ${
                isPicked ? "bg-accent text-accent-fg" : isToday ? "bg-accent-soft font-bold" : "hover:bg-surface-2"
              }`}
            >
              <span className="tabular-nums leading-none">{Number(key.slice(8))}</span>
              {/* Kept tight under the number: with mt-auto the dots drifted
                  toward the next row's date and read as belonging to it. */}
              <span className="mt-1 flex flex-wrap justify-center gap-0.5">
                {list.slice(0, 4).map((o) => (
                  <span
                    key={o.key}
                    className={`size-1.5 rounded-full ${isPicked ? "bg-accent-fg" : CATEGORY_STYLE[categoryOf(o.event.category)].dot}`}
                  />
                ))}
              </span>
            </button>
          );
        })}
      </div>

      {legend.length > 0 && (
        <ul className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted" aria-label={d.legend}>
          {legend.map((c) => (
            <li key={c} className="flex items-center gap-1.5">
              <span className={`size-1.5 rounded-full ${CATEGORY_STYLE[c].dot}`} aria-hidden />
              {d.categories[c]}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 border-t border-border pt-3">
        <h3 className="mb-2 flex items-baseline justify-between text-sm">
          <span className="font-bold">{f.dayLong(parseWall(picked))}</span>
          <span className="text-xs text-muted">{f.hebrew(parseWall(picked))}</span>
        </h3>
        {pickedList.length ? (
          <ul className="space-y-2">
            {pickedList.map((o) => (
              <li key={o.key}>
                <EventRowButton o={o} locale={locale} f={f} onSelect={onSelect} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-4 text-center text-sm text-muted">{d.noEventsDay}</p>
        )}
      </div>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="space-y-3 p-4" aria-hidden>
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="h-14 animate-pulse rounded-xl bg-surface-2" />
      ))}
    </div>
  );
}
