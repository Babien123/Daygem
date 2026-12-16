"use client";

import { gameById } from "@/games/registry";
import { setForPuzzle } from "./schedule";
import { useResults, useToday } from "./hooks";
import { dailyResult } from "./results-store";
import type { CatalogGame, GameResult } from "./types";

export interface DailySlotView {
  index: number;
  game: CatalogGame | null;
  seed: string | null;
  result: GameResult | undefined;
  state: "done" | "open" | "locked";
}

/** Today's Daily Set joined with the player's results. null until the client knows its date. */
export function useDaily() {
  const today = useToday();
  const results = useResults();
  if (!today) return null;
  const { slots: raw, theme } = setForPuzzle(today.puzzle);
  const slots: DailySlotView[] = raw.map((slot) => {
    const game = slot.gameId ? (gameById(slot.gameId) ?? null) : null;
    const result = slot.gameId ? dailyResult(results, today.puzzle, slot.gameId) : undefined;
    return {
      index: slot.index,
      game,
      seed: slot.seed,
      result,
      state: !game ? "locked" : result ? "done" : "open",
    };
  });
  const playable = slots.filter((s) => s.state !== "locked");
  const total = slots.reduce((sum, s) => sum + (s.result?.score ?? 0), 0);
  return {
    ...today,
    theme,
    slots,
    total,
    completed: slots.filter((s) => s.state === "done").length,
    playableCount: playable.length,
  };
}
