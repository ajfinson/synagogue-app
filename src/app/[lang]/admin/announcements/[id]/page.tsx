import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import { Suspense } from "react";
import { AdminGate } from "@/components/admin/admin-gate";
import { AnnouncementForm } from "@/components/admin/announcement-form";
import { Header } from "@/components/header";
import type { Locale } from "@/lib/config";
import { ANNOUNCEMENT_COLUMNS, type Announcement } from "@/lib/data";

export const metadata = { title: "Announcement", robots: { index: false } };

/** /admin/announcements/new creates; /admin/announcements/<id> edits. */
export default async function AnnouncementPage({ params, searchParams }: PageProps<"/[lang]/admin/announcements/[id]">) {
  const locale = (await lang()) as Locale;
  return (
    <>
      <Header locale={locale} path="/admin" />
      <main className="mx-auto w-full max-w-3xl px-4 pb-10">
        <Suspense fallback={<div className="card h-96 animate-pulse" />}>
          <AdminGate locale={locale}>
            {async (supabase) => {
              const [{ id }, { error }] = await Promise.all([params, searchParams]);
              if (id === "new") return <AnnouncementForm locale={locale} error={!!error} />;
              const { data } = await supabase.from("announcements").select(ANNOUNCEMENT_COLUMNS).eq("id", id).maybeSingle();
              if (!data) notFound();
              return <AnnouncementForm locale={locale} initial={data as Announcement} error={!!error} />;
            }}
          </AdminGate>
        </Suspense>
      </main>
    </>
  );
}
