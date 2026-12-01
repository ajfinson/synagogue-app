"use client";

import { useEffect, useMemo, useRef } from "react";
import { CATEGORY_STYLE, SITE, categoryOf, type Locale } from "@/lib/config";
import { buildOccurrenceIcs, googleOccurrenceUrl, googleSeriesUrl } from "@/lib/calendar-links";
import { describeRule, type Occurrence } from "@/lib/events";
import { getDictionary } from "@/lib/i18n";
import { parseWall } from "@/lib/time";
import { makeFormatters } from "./format";

type Props = { occurrence: Occurrence | null; locale: Locale; tz: string; onClose: () => void };

export function EventSheet({ occurrence: o, locale, tz, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const d = getDictionary(locale);
  const f = useMemo(() => makeFormatters(locale), [locale]);

  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    if (o && !dlg.open) dlg.showModal();
    if (!o && dlg.open) dlg.close();
  }, [o]);

  const downloadIcs = () => {
    if (!o) return;
    const blob = new Blob([buildOccurrenceIcs(o, tz, SITE.name[locale])], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `event-${o.dayKey}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const cat = o ? categoryOf(o.event.category) : "general";
  const recurrence = o
    ? describeRule(o.event.rrule, d.recurrence, d.weekdaysShort, (k) => f.dateShort(parseWall(k)), locale === "he" ? "עד" : "until")
    : null;
  const multiDay = o && o.event.all_day && o.endWall.getTime() > o.startWall.getTime();

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current?.close()}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-2xl border border-border bg-surface p-0 text-text shadow-2xl backdrop:backdrop-blur-sm max-sm:mb-0 max-sm:w-full max-sm:max-w-full max-sm:rounded-b-none"
    >
      {o && (
        <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <div className="mb-3 flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <span className={`mb-2 inline-block rounded-full px-2 py-0.5 text-xs ${CATEGORY_STYLE[cat].chip}`}>
                {d.categories[cat]}
              </span>
              <h2 className="text-xl font-bold leading-snug">{o.event.title}</h2>
            </div>
            <button
              onClick={() => ref.current?.close()}
              className="rounded-full p-2 text-muted hover:bg-surface-2"
              aria-label={d.close}
            >
              ✕
            </button>
          </div>

          <dl className="space-y-1.5 text-sm">
            <div>
              <dt className="sr-only">Date</dt>
              <dd className="font-semibold">
                {f.dayFull(o.startWall)}
                {multiDay && ` – ${f.dayFull(o.endWall)}`}
              </dd>
              <dd className="text-muted">{f.hebrew(o.startWall)}</dd>
            </div>
            <div>
              <dt className="sr-only">Time</dt>
              <dd>{o.event.all_day ? d.allDay : `${f.time(o.startWall)} – ${f.time(o.endWall)}`}</dd>
            </div>
            {recurrence && (
              <div>
                <dt className="sr-only">{d.repeats}</dt>
                <dd className="text-muted">↻ {recurrence}</dd>
              </div>
            )}
            {o.event.location && (
              <div>
                <dt className="sr-only">{d.location}</dt>
                <dd>📍 {o.event.location}</dd>
              </div>
            )}
          </dl>

          {o.event.description && (
            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed">{o.event.description}</p>
          )}

          <div className="mt-5 grid gap-2">
            <a href={googleOccurrenceUrl(o, tz)} target="_blank" rel="noopener noreferrer" className="btn-primary">
              <GoogleIcon /> {d.addToGoogle}
            </a>
            {o.event.rrule && (
              <a href={googleSeriesUrl(o.event, tz)} target="_blank" rel="noopener noreferrer" className="btn-ghost">
                ↻ {d.addSeriesToGoogle}
              </a>
            )}
            <button onClick={downloadIcs} className="btn-ghost">
              {d.downloadIcs}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
      <rect x="3" y="4" width="18" height="17" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M3 9h18M8 2v4M16 2v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
