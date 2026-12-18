import { dailySeed, type DailySlot, puzzleNumberFor } from "./daily";
<<<<<<< HEAD
import { pickFor } from "./daily-picks";
=======
>>>>>>> origin/main

/**
 * FIXED DAILY SET (Gustav, 2026-12-18). While this is on, the Daily Set is hand-picked instead of
 * rotating: slot 1 geography, slot 2 memory, slot 3 reaction. It also replaces Sunday theme days.
 *
 * How to change it:
 *   - `trios`      the sets that take turns, one per day, starting on `from`.
 *   - `overrides`  pin a specific date (YYYY-MM-DD) to its own trio; wins over `trios`.
 *   - `enabled`    set to false to go back to the automatic rotation (daily-pool.ts).
 * Dates before `from` keep the set they had, so old results and leaderboards stay valid.
<<<<<<< HEAD
 * The admin page can also pick a date's three games without code (daily-picks.ts); those win over this file.
=======
>>>>>>> origin/main
 * Every id must be a live game; a unit test checks this.
 */
export const FIXED_DAILY = {
  enabled: true,
  from: "2026-12-18",
  trios: [
    ["outline", "echo", "flinch"],
    ["shaperush", "afterimage", "pop"],
  ] as readonly (readonly [string, string, string])[],
  overrides: {} as Readonly<Record<string, readonly [string, string, string]>>,
};

const FROM_PUZZLE = puzzleNumberFor(FIXED_DAILY.from);

<<<<<<< HEAD
/** The hand-picked trio for a puzzle (admin page, then this file), or null when the automatic rotation applies. */
export function fixedTrioFor(puzzle: number, dateKey?: string): readonly string[] | null {
  const picked = dateKey ? pickFor(dateKey) : undefined;
  if (picked) return picked;
=======
/** The fixed trio for a puzzle, or null when the automatic rotation applies. */
export function fixedTrioFor(puzzle: number, dateKey?: string): readonly string[] | null {
>>>>>>> origin/main
  if (!FIXED_DAILY.enabled || puzzle < FROM_PUZZLE) return null;
  const pinned = dateKey ? FIXED_DAILY.overrides[dateKey] : undefined;
  if (pinned) return pinned;
  const n = FIXED_DAILY.trios.length;
  if (!n) return null;
  return FIXED_DAILY.trios[(puzzle - FROM_PUZZLE) % n]!;
}

export function fixedSetFor(puzzle: number, dateKey?: string): DailySlot[] | null {
  const trio = fixedTrioFor(puzzle, dateKey);
  return trio ? trio.map((gameId, index) => ({ index, gameId, seed: dailySeed(puzzle, gameId) })) : null;
}
