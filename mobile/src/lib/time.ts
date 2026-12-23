/**
 * The server sends local Amberg times without a time zone ("2026-12-24T19:00:00").
 * `new Date()` would read them in the PHONE's zone – wrong for anyone travelling.
 * No imports here, so `npm test` can run this file directly.
 */
const ZONE = "Europe/Berlin";

function zoneOffset(ts: number): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: ZONE, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric",
    hour: "numeric", minute: "numeric", second: "numeric",
  }).formatToParts(new Date(ts));
  const n = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return Date.UTC(n("year"), n("month") - 1, n("day"), n("hour"), n("minute"), n("second")) - Math.floor(ts / 1000) * 1000;
}

/** Amberg wall-clock time → the exact moment (ms). NaN if the text is not a date. */
export function berlinTime(iso: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(iso);
  if (!m) return NaN;
  const [y, mo, d, h, mi, s] = m.slice(1).map((x) => Number(x ?? 0));
  const wall = Date.UTC(y, mo - 1, d, h, mi, s);
  try {
    // Second pass: around a clock change the first guess may use the wrong offset.
    return wall - zoneOffset(wall - zoneOffset(wall));
  } catch {
    return new Date(y, mo - 1, d, h, mi, s).getTime();
  }
}

/** Today's weekday key in Amberg, as used for opening hours: mo, di, … so. */
export function berlinWeekday(now: number = Date.now()): string {
  let offset = 0;
  try {
    offset = zoneOffset(now);
  } catch {
    offset = -new Date(now).getTimezoneOffset() * 60_000;
  }
  return ["so", "mo", "di", "mi", "do", "fr", "sa"][new Date(now + offset).getUTCDay()];
}

export const REMIND_BEFORE_MS = 2 * 60 * 60 * 1000;

/** When to remind: 2 h before the start, or null if that moment has already passed. */
export function reminderTime(start: string, now: number = Date.now()): number | null {
  const at = berlinTime(start) - REMIND_BEFORE_MS;
  return Number.isNaN(at) || at <= now ? null : at;
}

/** Today's date in Amberg as "YYYY-MM-DD". */
export function berlinDate(now: number = Date.now()): string {
  let offset: number;
  try {
    offset = zoneOffset(now);
  } catch {
    offset = -new Date(now).getTimezoneOffset() * 60_000;
  }
  return new Date(now + offset).toISOString().slice(0, 10);
}

/** Calendar arithmetic on "YYYY-MM-DD" (in UTC, so clock changes cannot skip or repeat a day). */
export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

/** 0 = Monday … 6 = Sunday. */
export function weekdayIndex(date: string): number {
  return (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;
}
