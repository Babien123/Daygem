import { SITE } from "./config";
import { fixedTrioFor } from "./fixed-daily";
import type { CategoryId } from "./types";

/**
 * Theme day: once a week (Sunday) the whole Daily Set comes from one category.
 * Categories take turns, week by week, so each comes round about every three months.
 */
export const THEME_WEEKDAY = 0; // Sunday (0 = Sunday … 6 = Saturday)
export const THEME_ORDER: readonly CategoryId[] = [
  "words", "logic", "geography", "reaction", "knowledge", "spatial", "memory",
  "observation", "estimation", "numbers", "arcade", "sound", "strategy",
];

const DAY_MS = 86_400_000;
const dayNumber = (dateKey: string) => {
  const [y, m, d] = dateKey.split("-").map(Number);
  return Math.round(Date.UTC(y!, m! - 1, d!) / DAY_MS);
};

/** Calendar date (YYYY-MM-DD) of a puzzle number. */
export function dateKeyForPuzzle(puzzle: number): string {
  const d = new Date((dayNumber(SITE.launchDate) + puzzle - 1) * DAY_MS);
  return d.toISOString().slice(0, 10);
}

/** 0 = Sunday … 6 = Saturday, for a puzzle's date. */
export function weekdayOf(puzzle: number): number {
  return new Date((dayNumber(SITE.launchDate) + puzzle - 1) * DAY_MS).getUTCDay();
}

/** Monday-start week id. Puzzles in the same calendar week share it. */
export function weekOf(puzzle: number): number {
  return Math.floor((dayNumber(SITE.launchDate) + puzzle - 1 + 3) / 7);
}

/** All puzzles of the week that contains `puzzle`, Monday first (some may be before launch, < 1). */
export function puzzlesOfWeek(puzzle: number): number[] {
  const wd = (weekdayOf(puzzle) + 6) % 7; // Monday = 0
  return Array.from({ length: 7 }, (_, i) => puzzle - wd + i);
}

/** The theme category for a puzzle, or null on ordinary days (and while the fixed Daily Set is on). */
export function themeFor(puzzle: number): CategoryId | null {
  if (fixedTrioFor(puzzle, dateKeyForPuzzle(puzzle))) return null;
  return themeRotationFor(puzzle);
}

/** The theme a Sunday would get from the weekly rotation, ignoring the fixed Daily Set. */
export function themeRotationFor(puzzle: number): CategoryId | null {
  if (weekdayOf(puzzle) !== THEME_WEEKDAY) return null;
  const k = weekOf(puzzle) - weekOf(1);
  return THEME_ORDER[((k % THEME_ORDER.length) + THEME_ORDER.length) % THEME_ORDER.length]!;
}

/** The next theme day on or after `puzzle` (within a year), or null while the fixed Daily Set replaces them. */
export function nextThemeDay(puzzle: number): { puzzle: number; category: CategoryId } | null {
  for (let p = puzzle; p < puzzle + 400; p++) {
    const c = themeFor(p);
    if (c) return { puzzle: p, category: c };
  }
  return null;
}
