import { lang } from "next/root-params";
import { Suspense } from "react";
import { EventForm } from "@/components/admin/event-form";
import { AdminGate } from "@/components/admin/admin-gate";
import { Header } from "@/components/header";
import { SITE, type Locale } from "@/lib/config";
import { EVENT_COLUMNS } from "@/lib/data";
import type { EventRow } from "@/lib/events";
import { emptyFormValues, eventToFormValues } from "@/lib/form-values";

export const metadata = { title: "New event", robots: { index: false } };

export default async function NewEventPage({ searchParams }: PageProps<"/[lang]/admin/events/new">) {
  const locale = (await lang()) as Locale;
  return (
    <>
      <Header locale={locale} path="/admin/events/new" />
      <main className="mx-auto w-full max-w-3xl px-4 pb-10">
        <Suspense fallback={<div className="card h-96 animate-pulse" />}>
          <AdminGate locale={locale}>
            {async (supabase) => {
              const { from } = await searchParams;
              let initial = emptyFormValues(SITE.timeZone);
              if (typeof from === "string") {
                const { data } = await supabase.from("events").select(EVENT_COLUMNS).eq("id", from).maybeSingle();
                if (data) {
                  // Duplicate: same details, new event.
                  const { id: _ignored, ...copy } = eventToFormValues(data as EventRow, SITE.timeZone);
                  void _ignored;
                  initial = copy;
                }
              }
              return <EventForm locale={locale} initial={initial} />;
            }}
          </AdminGate>
        </Suspense>
      </main>
    </>
  );
}
