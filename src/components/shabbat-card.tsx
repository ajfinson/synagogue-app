"use client";

import { useMemo } from "react";
import { SITE, type Locale } from "@/lib/config";
import { getDictionary } from "@/lib/i18n";
import type { ShabbatWindow } from "@/lib/jewish-calendar";
import { toWall } from "@/lib/time";
import { makeFormatters, useNow } from "./format";
import { CandleIcon, StarsIcon } from "./icons";

type Props = { windows: ShabbatWindow[]; locale: Locale; tz: string };

export function ShabbatCard({ windows, locale, tz }: Props) {
  const d = getDictionary(locale);
  const f = useMemo(() => makeFormatters(locale), [locale]);
  const now = useNow();

  // Before hydration we don't know the time; show the first window as a stable placeholder.
  const w = now === null ? windows[0] : windows.find((x) => new Date(x.havdalah).getTime() > now);
  if (!w) return null;

  const candles = toWall(new Date(w.candles), tz);
  const havdalah = toWall(new Date(w.havdalah), tz);
  const title = w.names.length ? w.names.join(" · ") : d.shabbat;

  return (
    <section className="card p-4" aria-label={w.holiday ? d.upcomingHoliday : d.thisShabbat}>
      <p className="text-xs font-semibold uppercase tracking-wide text-accent">
        {w.holiday ? d.upcomingHoliday : d.thisShabbat}
      </p>
      <h2 className="mt-0.5 text-lg font-bold">{title}</h2>
      <dl className="mt-3 grid grid-cols-2 gap-3">
        <Time
          label={d.candleLighting}
          icon={<CandleIcon className="size-4 text-gold" />}
          day={f.dayLong(candles)}
          time={f.time(candles)}
        />
        <Time
          label={d.havdalah}
          icon={<StarsIcon className="size-4 text-accent" />}
          day={f.dayLong(havdalah)}
          time={f.time(havdalah)}
        />
      </dl>
      <p className="mt-3 text-xs text-muted">
        {d.timesFor} {SITE.zmanim.cityLabel[locale]} · {d.candleOffset(SITE.zmanim.candleLightingMins)}
      </p>
    </section>
  );
}

function Time({
  label,
  icon,
  day,
  time,
}: {
  label: string;
  icon: React.ReactNode;
  day: string;
  time: string;
}) {
  return (
    <div className="rounded-xl bg-surface-2/60 p-3">
      <dt className="flex items-center gap-1.5 text-xs text-muted">
        {icon}
        {label}
      </dt>
      <dd className="text-2xl font-bold tabular-nums">{time}</dd>
      <dd className="text-xs text-muted">{day}</dd>
    </div>
  );
}
