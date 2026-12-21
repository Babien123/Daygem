import type { GameResult } from "./types";

/** "Continue playing": games this device played, most recently played first, each once. */
export function recentlyPlayed(results: readonly Pick<GameResult, "gameId" | "finishedAt">[], limit = 10): string[] {
  const last = new Map<string, string>();
  for (const r of results) {
    const prev = last.get(r.gameId);
    if (!prev || r.finishedAt > prev) last.set(r.gameId, r.finishedAt);
  }
  return [...last.entries()]
    .sort((a, b) => (a[1] < b[1] ? 1 : a[1] > b[1] ? -1 : 0))
    .slice(0, limit)
    .map(([id]) => id);
}
