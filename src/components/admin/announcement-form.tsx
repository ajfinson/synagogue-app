import Link from "next/link";
import { saveAnnouncement } from "@/app/[lang]/admin/actions";
import type { Locale } from "@/lib/config";
import type { Announcement } from "@/lib/data";
import { getDictionary } from "@/lib/i18n";

type Props = { locale: Locale; initial?: Announcement; error?: boolean };

export function AnnouncementForm({ locale, initial, error }: Props) {
  const a = getDictionary(locale).admin;
  return (
    <form action={saveAnnouncement} className="card space-y-4 p-4">
      <h1 className="text-lg font-bold">{initial ? a.editAnnouncement : a.newAnnouncement}</h1>
      <input type="hidden" name="lang" value={locale} />
      {initial && <input type="hidden" name="id" value={initial.id} />}

      <label className="block">
        <span className="label">{a.fTitle}</span>
        <input name="title" required maxLength={200} defaultValue={initial?.title} className="field" />
      </label>
      <label className="block">
        <span className="label">{a.fBody}</span>
        <textarea name="body" rows={5} defaultValue={initial?.body ?? ""} className="field" />
      </label>
      <label className="block">
        <span className="label">{a.fExpires}</span>
        <input name="expires_on" type="date" defaultValue={initial?.expires_on ?? ""} className="field" />
      </label>
      <label className="flex items-center gap-2">
        <input name="pinned" type="checkbox" defaultChecked={initial?.pinned ?? false} className="size-4" />
        {a.fPinned}
      </label>
      <label className="flex items-center gap-2">
        <input name="published" type="checkbox" defaultChecked={initial?.published ?? true} className="size-4" />
        {a.fPublished}
      </label>

      {error && <p className="text-sm text-rose-600">{a.errorGeneric}</p>}

      <div className="flex gap-2">
        <button className="btn-primary">{a.save}</button>
        <Link href={`/${locale}/admin`} className="btn-ghost">
          {a.cancel}
        </Link>
      </div>
    </form>
  );
}
