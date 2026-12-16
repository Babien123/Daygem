import { DAILY_GAMES, LIVE_GAMES } from "@/games/registry";
import { dailySetFor, type DailySlot, themeSetFor } from "./daily";
import { themeFor } from "./theme";
import type { CategoryId } from "./types";

/** The Daily Set for any puzzle number: a theme day pulls from every live game in its category. */
export function setForPuzzle(puzzle: number): { slots: DailySlot[]; theme: CategoryId | null } {
  const theme = themeFor(puzzle);
  if (theme) return { slots: themeSetFor(puzzle, theme, LIVE_GAMES), theme };
  return { slots: dailySetFor(puzzle, DAILY_GAMES), theme: null };
}

export function gamesForPuzzle(puzzle: number): string[] {
  return setForPuzzle(puzzle).slots.flatMap((s) => (s.gameId ? [s.gameId] : []));
}

export function isInSet(puzzle: number, gameId: string): boolean {
  return gamesForPuzzle(puzzle).includes(gameId);
}
