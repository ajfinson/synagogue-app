"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { saveEvent, type SaveState } from "@/app/[lang]/admin/actions";
import { CATEGORIES, type Locale } from "@/lib/config";
import { WEEKDAY_CODES } from "@/lib/events";
import { getDictionary } from "@/lib/i18n";
import { parseWall } from "@/lib/time";

export type EventFormValues = {
  id?: string;
  title: string;
  description: string;
  location: string;
  date: string;
  endDate: string;
  startTime: string;
  endTime: string;
  allDay: boolean;
  category: string;
  freq: "" | "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";
  byday: string[];
  until: string;
  exdates: string[];
  published: boolean;
};

export function EventForm({ locale, initial }: { locale: Locale; initial: EventFormValues }) {
  const d = getDictionary(locale);
  const a = d.admin;
  const [state, action, pending] = useActionState<SaveState, FormData>(saveEvent, {});
  const [allDay, setAllDay] = useState(initial.allDay);
  const [freq, setFreq] = useState(initial.freq);
  const [date, setDate] = useState(initial.date);
  const [byday, setByday] = useState<string[]>(
    initial.byday.length ? initial.byday : [WEEKDAY_CODES[parseWall(initial.date).getUTCDay()]],
  );
  const [exdates, setExdates] = useState<string[]>(initial.exdates);
  const [skipInput, setSkipInput] = useState("");

  const toggleDay = (code: string) =>
    setByday((cur) => (cur.includes(code) ? cur.filter((c) => c !== code) : [...cur, code]));

  return (
    <form action={action} className="card space-y-5 p-5">
      <h1 className="text-xl font-bold">{initial.id ? a.editEvent : a.newEvent}</h1>
      <input type="hidden" name="lang" value={locale} />
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="exdates" value={JSON.stringify(exdates)} />

      <label className="block">
        <span className="label">{a.fTitle}</span>
        <input name="title" required defaultValue={initial.title} className="field" />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="label">{a.fDate}</span>
          <input
            name="date"
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="field"
          />
        </label>
        <label className="flex items-center gap-2 self-end pb-3">
          <input
            name="all_day"
            type="checkbox"
            checked={allDay}
            onChange={(e) => setAllDay(e.target.checked)}
            className="size-5 accent-[var(--accent)]"
          />
          <span>{a.fAllDay}</span>
        </label>
        {allDay ? (
          <label className="block">
            <span className="label">{a.fEndDate}</span>
            <input name="end_date" type="date" min={date} defaultValue={initial.endDate} className="field" />
          </label>
        ) : (
          <>
            <label className="block">
              <span className="label">{a.fStart}</span>
              <input name="start_time" type="time" required defaultValue={initial.startTime} className="field" />
            </label>
            <label className="block">
              <span className="label">{a.fEnd}</span>
              <input name="end_time" type="time" defaultValue={initial.endTime} className="field" />
            </label>
          </>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="label">{a.fCategory}</span>
          <select name="category" defaultValue={initial.category} className="field">
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {d.categories[c]}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="label">{a.fLocation}</span>
          <input name="location" defaultValue={initial.location} className="field" />
        </label>
      </div>

      <label className="block">
        <span className="label">{a.fDescription}</span>
        <textarea name="description" rows={4} defaultValue={initial.description} className="field" />
      </label>

      {/* Recurrence */}
      <fieldset className="space-y-4 rounded-xl border border-border p-4">
        <label className="block">
          <span className="label">{a.fRepeat}</span>
          <select
            name="freq"
            value={freq}
            onChange={(e) => setFreq(e.target.value as EventFormValues["freq"])}
            className="field"
          >
            <option value="">{a.fRepeatNone}</option>
            {(["DAILY", "WEEKLY", "MONTHLY", "YEARLY"] as const).map((f) => (
              <option key={f} value={f}>
                {d.recurrence[f]}
              </option>
            ))}
          </select>
        </label>

        {freq === "WEEKLY" && (
          <div>
            <span className="label">{a.fOnDays}</span>
            <div className="flex flex-wrap gap-2">
              {WEEKDAY_CODES.map((code, i) => (
                <label
                  key={code}
                  className={`cursor-pointer rounded-lg border px-3 py-1.5 text-sm ${
                    byday.includes(code) ? "border-accent bg-accent text-accent-fg" : "border-border"
                  }`}
                >
                  <input
                    type="checkbox"
                    name="byday"
                    value={code}
                    checked={byday.includes(code)}
                    onChange={() => toggleDay(code)}
                    className="sr-only"
                  />
                  {d.weekdaysShort[i]}
                </label>
              ))}
            </div>
          </div>
        )}

        {freq && (
          <>
            <label className="block">
              <span className="label">{a.fUntil}</span>
              <input name="until" type="date" min={date} defaultValue={initial.until} className="field" />
            </label>
            <div>
              <span className="label">{a.fSkip}</span>
              <div className="flex gap-2">
                <input
                  type="date"
                  min={date}
                  value={skipInput}
                  onChange={(e) => setSkipInput(e.target.value)}
                  className="field"
                />
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => {
                    if (skipInput && !exdates.includes(skipInput)) setExdates([...exdates, skipInput].sort());
                    setSkipInput("");
                  }}
                >
                  {a.fSkipAdd}
                </button>
              </div>
              {exdates.length > 0 && (
                <ul className="mt-2 flex flex-wrap gap-2">
                  {exdates.map((x) => (
                    <li key={x} className="flex items-center gap-1 rounded-full bg-surface-2 px-3 py-1 text-sm" dir="ltr">
                      {x}
                      <button
                        type="button"
                        aria-label={a.remove}
                        className="text-muted hover:text-rose-600"
                        onClick={() => setExdates(exdates.filter((e) => e !== x))}
                      >
                        ✕
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </fieldset>

      <label className="flex items-center gap-2">
        <input
          name="published"
          type="checkbox"
          defaultChecked={initial.published}
          className="size-5 accent-[var(--accent)]"
        />
        <span>{a.fPublished}</span>
      </label>

      {state.error && <p className="text-sm text-rose-600">{state.error}</p>}

      <div className="flex gap-2">
        <button className="btn-primary" disabled={pending}>
          {a.save}
        </button>
        <Link href={`/${locale}/admin`} className="btn-ghost">
          {a.cancel}
        </Link>
      </div>
    </form>
  );
}
