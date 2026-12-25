/** When a daily reminder is due. Pure, shared by the server and its tests. */

/** The times a player can pick, as local hours. New games unlock at midnight; nobody wants a buzz then. */
export const REMINDER_HOURS = [
  { hour: 8, label: "Morning" },
  { hour: 12, label: "Lunch" },
  { hour: 18, label: "Evening" },
] as const;
export const DEFAULT_HOUR = 8;
export const isReminderHour = (h: unknown): h is number => REMINDER_HOURS.some((x) => x.hour === h);

export function isTimeZone(tz: unknown): tz is string {
  if (typeof tz !== "string" || !tz || tz.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

function localParts(at: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }).formatToParts(at);
  const n = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { y: n("year"), m: n("month"), d: n("day"), h: n("hour"), min: n("minute"), s: n("second") };
}

/** The calendar date (YYYY-MM-DD) on a wall in that time zone. */
export function dateKeyIn(at: Date, timeZone: string): string {
  const p = localParts(at, timeZone);
  return `${p.y}-${String(p.m).padStart(2, "0")}-${String(p.d).padStart(2, "0")}`;
}

/** How far that zone's clock is ahead of UTC at a moment, in ms. */
function offsetAt(at: number, timeZone: string): number {
  const p = localParts(new Date(at), timeZone);
  return Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s) - Math.floor(at / 1000) * 1000;
}

/** The next time after `now` that the clock in `timeZone` shows `hour`:00. Follows summer time. */
export function nextReminder(now: Date, timeZone: string, hour: number): Date {
  const p = localParts(now, timeZone);
  for (let day = 0; ; day++) {
    const wall = Date.UTC(p.y, p.m - 1, p.d + day, hour);
    // The offset is needed at the answer itself, so guess once and correct.
    const guess = wall - offsetAt(wall, timeZone);
    const at = wall - offsetAt(guess, timeZone);
    if (at > now.getTime()) return new Date(at);
  }
}
