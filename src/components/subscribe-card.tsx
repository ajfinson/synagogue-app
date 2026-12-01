"use client";

import { useSyncExternalStore } from "react";
import type { Locale } from "@/lib/config";
import { googleSubscribeUrl } from "@/lib/calendar-links";
import { getDictionary } from "@/lib/i18n";

const noop = () => () => {};

export function SubscribeCard({ locale }: { locale: Locale }) {
  const d = getDictionary(locale);
  const origin = useSyncExternalStore(noop, () => window.location.origin, () => "");
  const feed = `${origin}/calendar.ics`;

  return (
    <section className="card p-4">
      <h2 className="font-bold">{d.subscribe}</h2>
      <p className="mt-1 text-sm text-muted">{d.subscribeHint}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <a
          href={origin ? googleSubscribeUrl(feed) : undefined}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-primary"
        >
          {d.subscribeGoogle}
        </a>
        <a href={origin ? feed.replace(/^https?:/, "webcal:") : undefined} className="btn-ghost">
          {d.subscribeOther}
        </a>
      </div>
    </section>
  );
}
