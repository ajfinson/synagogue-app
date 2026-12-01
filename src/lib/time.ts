// Time-zone helpers. Runs in both server and browser (Intl only, no deps).
//
// "Wall" dates: a Date whose UTC fields hold the local wall-clock time in the
// synagogue's time zone. We expand recurrence rules on wall dates so a weekly
// 9:00 service stays at 9:00 across daylight-saving changes.

const fmtCache = new Map<string, Intl.DateTimeFormat>();

function partsFormatter(tz: string) {
  let f = fmtCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    fmtCache.set(tz, f);
  }
  return f;
}

/** Real instant -> wall date (UTC fields = local time in tz). */
export function toWall(instant: Date, tz: string): Date {
  const p: Record<string, number> = {};
  for (const part of partsFormatter(tz).formatToParts(instant)) {
    if (part.type !== "literal") p[part.type] = Number(part.value);
  }
  return new Date(Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second));
}

/** Wall date -> real instant. */
export function fromWall(wall: Date, tz: string): Date {
  let guess = wall.getTime();
  for (let i = 0; i < 3; i++) {
    const offset = toWall(new Date(guess), tz).getTime() - guess;
    const next = wall.getTime() - offset;
    if (next === guess) break;
    guess = next;
  }
  return new Date(guess);
}

const pad = (n: number, w = 2) => String(n).padStart(w, "0");

/** "YYYY-MM-DD" of a wall date. */
export function wallDateKey(wall: Date): string {
  return `${wall.getUTCFullYear()}-${pad(wall.getUTCMonth() + 1)}-${pad(wall.getUTCDate())}`;
}

/** "HH:MM" of a wall date. */
export function wallTime(wall: Date): string {
  return `${pad(wall.getUTCHours())}:${pad(wall.getUTCMinutes())}`;
}

/** Local "YYYY-MM-DD" of an instant in tz. */
export function dateKey(instant: Date, tz: string): string {
  return wallDateKey(toWall(instant, tz));
}

/** Parse "YYYY-MM-DD" (+ optional "HH:MM") into a wall date. */
export function parseWall(date: string, time = "00:00"): Date {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  return new Date(Date.UTC(y, m - 1, d, hh || 0, mm || 0));
}

/** Compact iCal / Google format of a wall date: YYYYMMDDTHHMMSS (or YYYYMMDD). */
export function compactWall(wall: Date, dateOnly = false): string {
  const d = `${wall.getUTCFullYear()}${pad(wall.getUTCMonth() + 1)}${pad(wall.getUTCDate())}`;
  if (dateOnly) return d;
  return `${d}T${pad(wall.getUTCHours())}${pad(wall.getUTCMinutes())}${pad(wall.getUTCSeconds())}`;
}

export function addDays(wall: Date, days: number): Date {
  return new Date(wall.getTime() + days * 86_400_000);
}
