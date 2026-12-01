import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import { Suspense } from "react";
import { AdminGate } from "@/components/admin/admin-gate";
import { EventForm } from "@/components/admin/event-form";
import { Header } from "@/components/header";
import { SITE, type Locale } from "@/lib/config";
import { EVENT_COLUMNS } from "@/lib/data";
import type { EventRow } from "@/lib/events";
import { eventToFormValues } from "@/lib/form-values";

export const metadata = { title: "Edit event", robots: { index: false } };

export default async function EditEventPage({ params }: PageProps<"/[lang]/admin/events/[id]">) {
  const locale = (await lang()) as Locale;
  return (
    <>
      <Header locale={locale} path="/admin" />
      <main className="mx-auto w-full max-w-3xl px-4 pb-10">
        <Suspense fallback={<div className="card h-96 animate-pulse" />}>
          <AdminGate locale={locale}>
            {async (supabase) => {
              const { id } = await params;
              const { data } = await supabase.from("events").select(EVENT_COLUMNS).eq("id", id).maybeSingle();
              if (!data) notFound();
              return <EventForm locale={locale} initial={eventToFormValues(data as EventRow, SITE.timeZone)} />;
            }}
          </AdminGate>
        </Suspense>
      </main>
    </>
  );
}
