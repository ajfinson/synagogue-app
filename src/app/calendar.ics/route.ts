import { buildFeed } from "@/lib/calendar-links";
import { SITE } from "@/lib/config";
import { getPublishedEvents } from "@/lib/data";

// Public subscription feed: webcal://<host>/calendar.ics
export async function GET() {
  const { events } = await getPublishedEvents();
  const body = buildFeed(events, SITE.timeZone, `${SITE.name.he} · ${SITE.name.en}`);
  return new Response(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="calendar.ics"',
    },
  });
}
