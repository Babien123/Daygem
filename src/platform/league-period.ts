import { SITE } from "./config";
import { puzzleNumberFor } from "./daily";
import { dateKeyForPuzzle, puzzlesOfWeek, weekOf } from "./theme";

/**
 * A league season: the run of days whose results count before players move up or down.
 * Real leagues (server) use SITE.leaguePeriod; a week is Monday to Sunday, a month is a calendar month.
 */
export type PeriodKind = "week" | "month";

export interface Period {
  kind: PeriodKind;
  /** Stable id stored with league groups: "m2026-12" or "w2941". */
  id: string;
  /** Every puzzle of the period, first day first (some may be before launch, < 1). */
  puzzles: number[];
  /** How many of your best days count. */
  bestDays: number;
  /** "December 2026" or "Week of 14 Dec". */
  label: string;
}

export const BEST_DAYS_BY_PERIOD: Record<PeriodKind, number> = { week: 5, month: 20 };

export function periodFor(puzzle: number, kind: PeriodKind = SITE.leaguePeriod): Period {
  if (kind === "week") {
    const puzzles = puzzlesOfWeek(puzzle);
    const first = dateKeyForPuzzle(puzzles[0]!);
    const label = `Week of ${new Date(`${first}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })}`;
    return { kind, id: `w${weekOf(puzzle)}`, puzzles, bestDays: BEST_DAYS_BY_PERIOD.week, label };
  }
  const key = dateKeyForPuzzle(puzzle); // YYYY-MM-DD
  const [y, m] = key.split("-").map(Number) as [number, number];
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const firstPuzzle = puzzleNumberFor(`${key.slice(0, 7)}-01`);
  const puzzles = Array.from({ length: days }, (_, i) => firstPuzzle + i);
  const label = new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
  return { kind, id: `m${key.slice(0, 7)}`, puzzles, bestDays: BEST_DAYS_BY_PERIOD.month, label };
}

/** The period just before this one. */
export function previousPeriod(p: Period): Period {
  return periodFor(p.puzzles[0]! - 1, p.kind);
}

/** Local midnight when the period ends (the day after its last puzzle), for a countdown. */
export function periodEnd(p: Period, now = new Date()): Date {
  const last = dateKeyForPuzzle(p.puzzles[p.puzzles.length - 1]!);
  const [y, m, d] = last.split("-").map(Number) as [number, number, number];
  const end = new Date(now);
  end.setFullYear(y, m - 1, d + 1);
  end.setHours(0, 0, 0, 0);
  return end;
}
