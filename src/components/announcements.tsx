import type { Locale } from "@/lib/config";
import type { Announcement } from "@/lib/data";
import { getDictionary } from "@/lib/i18n";

const URL_RE = /(https?:\/\/[^\s<]+[^\s<.,;:!?)"'])/g;

/** Plain text with clickable links and kept line breaks. */
function Linkified({ text }: { text: string }) {
  return (
    <>
      {text.split(URL_RE).map((part, i) =>
        i % 2 === 1 ? (
          <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="break-all text-accent underline" dir="ltr">
            {part}
          </a>
        ) : (
          part
        ),
      )}
    </>
  );
}

export function Announcements({ items, locale }: { items: Announcement[]; locale: Locale }) {
  if (!items.length) return null;
  const d = getDictionary(locale);
  return (
    <section className="card divide-y divide-border" aria-label={d.announcements}>
      {items.map((a) => (
        <article key={a.id} className="p-4">
          <h2 className="flex items-center gap-2 font-bold">
            {a.pinned && (
              <span className="text-sm" title={d.pinned} aria-label={d.pinned}>
                📌
              </span>
            )}
            {a.title}
          </h2>
          {a.body && (
            <p className="mt-1 whitespace-pre-line text-sm text-text/85">
              <Linkified text={a.body} />
            </p>
          )}
        </article>
      ))}
    </section>
  );
}
