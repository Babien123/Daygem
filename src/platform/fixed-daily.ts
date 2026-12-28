import { dailySeed, type DailySlot, puzzleNumberFor } from "./daily";
import { pickFor } from "./daily-picks";

/**
 * THE DAILY SET (Gustav, 2026-12-28): slot 1 geography, slot 2 memory, slot 3 one of the rest. Only
 * games he has approved (`rotation`) are used; each list goes round in its own order, one step a day.
 * It also replaces Sunday theme days.
 *
 * How to change it:
 *   - `rotation`   the approved games. Changing a list changes past days too, so when you edit it,
 *                  keep the old lists for the days already played (as `trios` does before `rotationFrom`).
 *   - `overrides`  pin a specific date (YYYY-MM-DD) to its own trio; wins over the rest.
 *   - `enabled`    set to false to go back to the automatic rotation (daily.ts, same approved games).
 * The admin page can also pick a date's three games without code (daily-picks.ts); those win over this file.
 * Every id must be a live game; a unit test checks this.
 */
export const FIXED_DAILY = {
  enabled: true,
  /** First day of the hand-picked sets: `trios` took turns, one per day. */
  from: "2026-12-18",
  trios: [
    ["outline", "echo", "flinch"],
    ["shaperush", "afterimage", "pop"],
  ] as readonly (readonly [string, string, string])[],
  /** First day of the approved rotation below. */
  rotationFrom: "2026-12-30",
  rotation: {
    geography: ["flagrush", "outline", "flags", "shaperush"],
    memory: ["retrace", "echo", "afterimage"],
    // Ordered so the same category never comes two days in a row, also when the list starts over.
    third: [
      "snap", "stack", "arrows", "angle", "fuse", "freehand", "stick", "whack",
      "tick", "pop", "drift", "tether", "bisect", "flinch", "orbit", "deadon",
    ],
  } as Readonly<Record<"geography" | "memory" | "third", readonly string[]>>,
  overrides: {
    // The first three days, as the automatic rotation of that time picked them.
    "2026-12-15": ["borders", "afterimage", "linkword"],
    "2026-12-16": ["truescale", "lastorders", "exactchange"],
    "2026-12-17": ["warmer", "echo", "thread"],
  } as Readonly<Record<string, readonly [string, string, string]>>,
};

const FROM_PUZZLE = puzzleNumberFor(FIXED_DAILY.from);
const ROTATION_PUZZLE = puzzleNumberFor(FIXED_DAILY.rotationFrom);

/** The approved games for the n:th day of the rotation (0 = its first day). */
export function rotationTrio(n: number): readonly [string, string, string] {
  const { geography, memory, third } = FIXED_DAILY.rotation;
  // Geography moves one extra step per lap of the third list; otherwise the same pairs would always meet.
  const lap = Math.floor(n / third.length);
  return [geography[(n + lap) % geography.length]!, memory[n % memory.length]!, third[n % third.length]!];
}

/** The hand-picked trio for a puzzle (admin page, then this file), or null when the automatic rotation applies. */
export function fixedTrioFor(puzzle: number, dateKey?: string): readonly string[] | null {
  const picked = dateKey ? pickFor(dateKey) : undefined;
  if (picked) return picked;
  const pinned = dateKey ? FIXED_DAILY.overrides[dateKey] : undefined;
  if (pinned) return pinned;
  if (!FIXED_DAILY.enabled || puzzle < FROM_PUZZLE) return null;
  if (puzzle >= ROTATION_PUZZLE) return rotationTrio(puzzle - ROTATION_PUZZLE);
  return FIXED_DAILY.trios[(puzzle - FROM_PUZZLE) % FIXED_DAILY.trios.length]!;
}

export function fixedSetFor(puzzle: number, dateKey?: string): DailySlot[] | null {
  const trio = fixedTrioFor(puzzle, dateKey);
  return trio ? trio.map((gameId, index) => ({ index, gameId, seed: dailySeed(puzzle, gameId) })) : null;
}
