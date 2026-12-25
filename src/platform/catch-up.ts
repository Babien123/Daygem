import { gameById } from "@/games/registry";
import { gamesForPuzzle } from "./schedule";
import type { PlayableGame } from "./types";

/** The games a missed day can be caught up with (any one is enough), quickest first. */
export function catchUpGames(puzzle: number): PlayableGame[] {
  return gamesForPuzzle(puzzle)
    .map((id) => gameById(id))
    .filter((g): g is PlayableGame => g?.status === "live")
    .sort((a, b) => a.durationSec - b.durationSec);
}

export const catchUpHref = (gameId: string, puzzle: number) => `/play/${gameId}?mode=ghost&puzzle=${puzzle}&catchup=1`;
