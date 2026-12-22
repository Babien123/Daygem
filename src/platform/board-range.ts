import { puzzleNumberFor } from "./daily";
import { dateKeyForPuzzle, puzzlesOfWeek } from "./theme";

/** The four boards every game has. */
export type BoardRange = "day" | "week" | "month" | "all";

export const RANGES: readonly { id: BoardRange; label: string; /** "out of 24 players today" */ when: string; /** "Your place this week" */ place: string }[] = [
  { id: "day", label: "Today", when: "today", place: "today" },
  { id: "week", label: "Week", when: "this week", place: "this week" },
  { id: "month", label: "Month", when: "this month", place: "this month" },
  { id: "all", label: "All time", when: "all time", place: "of all time" },
];

/** With fewer players than this today, a board opens on all time instead: a nearly empty list says little. */
export const MIN_TODAY = 5;
/** What a board opens on before you pick a tab. The server knows how many have played, so it answers this. */
export type AskRange = BoardRange | "auto";

export const isRange = (x: unknown): x is BoardRange => x === "day" || x === "week" || x === "month" || x === "all";
export const rangeInfo = (r: BoardRange) => RANGES.find((x) => x.id === r)!;

/** First and last day (puzzle numbers) of the range that holds `puzzle`; null for all time. Weeks start on Monday. */
export function rangeDays(range: BoardRange, puzzle: number): { from: number; to: number } | null {
  if (range === "all") return null;
  if (range === "day") return { from: puzzle, to: puzzle };
  if (range === "week") {
    const w = puzzlesOfWeek(puzzle);
    return { from: w[0]!, to: w[6]! };
  }
  const key = dateKeyForPuzzle(puzzle);
  const [y, m] = key.split("-").map(Number) as [number, number];
  const from = puzzleNumberFor(`${key.slice(0, 7)}-01`);
  return { from, to: from + new Date(Date.UTC(y, m, 0)).getUTCDate() - 1 };
}
