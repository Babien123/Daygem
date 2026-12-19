import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { DifficultyId, RoundOutcome } from "@/platform/types";

/**
 * Viewpoint: a stack of cubes, and an eye looking at it from one side. Which flat outline does
 * the eye see? Columns stand on the floor with no gaps, so from any side you see, for each step
 * across, the tallest column in that line. Wrong outlines are the classic slips: the mirror image
 * (looking from the opposite side), the view from the side next to it, only the nearest row, or
 * one column off by one. Stacks are rejected unless every column's top shows.
 */

/** heights[y][x]. +x runs east (down-right on screen), +y south (down-left). */
export type Heights = number[][];
/** Where the eye stands. South and east are the two near sides; north and west are behind. */
export type Side = "south" | "east" | "north" | "west";

export const ROUNDS = 10;
export const ROUND_MS = 15_000;

export const PLANS: Record<DifficultyId, { n: number; maxH: number; sides: Side[] }[]> = (() => {
  const near: Side[] = ["south", "east"];
  const all: Side[] = ["south", "east", "north", "west"];
  const P = (n: number, maxH: number, sides: Side[], k: number) => Array.from({ length: k }, () => ({ n, maxH, sides }));
  return {
    easy: [...P(3, 3, near, 4), ...P(3, 3, all, 3), ...P(4, 3, all, 3)],
    normal: [...P(3, 3, near, 3), ...P(4, 3, all, 4), ...P(4, 4, all, 3)],
    hard: [...P(4, 3, all, 3), ...P(4, 4, all, 3), ...P(5, 4, all, 4)],
  };
})();

export interface Round {
  index: number;
  heights: Heights;
  side: Side;
  /** Each outline: column heights, left to right as the eye sees them. */
  options: number[][];
  correct: number;
  maxH: number;
}

/** The outline seen from a side, left to right as that viewer sees it. */
export function outline(h: Heights, side: Side): number[] {
  const n = h.length;
  const col = (x: number) => Math.max(...h.map((row) => row[x]!));
  const row = (y: number) => Math.max(...h[y]!);
  const idx = Array.from({ length: n }, (_, i) => i);
  if (side === "south") return idx.map(col); // facing north: west on the left
  if (side === "north") return idx.map((i) => col(n - 1 - i)); // facing south: east on the left
  if (side === "east") return idx.map((i) => row(n - 1 - i)); // facing west: south on the left
  return idx.map(row); // west, facing east: north on the left
}

/** Only the nearest row, as if the columns behind didn't count. */
function nearestRow(h: Heights, side: Side): number[] {
  const n = h.length;
  const idx = Array.from({ length: n }, (_, i) => i);
  if (side === "south") return idx.map((x) => h[n - 1]![x]!);
  if (side === "north") return idx.map((i) => h[0]![n - 1 - i]!);
  if (side === "east") return idx.map((i) => h[n - 1 - i]![n - 1]!);
  return idx.map((y) => h[y]![0]!);
}

const NEXT: Record<Side, Side> = { south: "east", east: "north", north: "west", west: "south" };

/** Share of a column's top that the isometric viewer can see (rays toward the viewer, sampled). */
export function topVisibility(h: Heights, x: number, y: number): number {
  const n = h.length;
  const z = h[y]![x]!;
  const S = 4;
  let seen = 0;
  for (let i = 0; i < S; i++)
    for (let j = 0; j < S; j++) {
      const px = x + (i + 0.5) / S;
      const py = y + (j + 0.5) / S;
      let hidden = false;
      for (let t = 0.01; t < 2 * n + 4 && !hidden; t += 0.03) {
        const cx = Math.floor(px + t);
        const cy = Math.floor(py + t);
        if (cx >= n || cy >= n) break;
        if (h[cy]![cx]! > z + t) hidden = true;
      }
      if (!hidden) seen++;
    }
  return seen / (S * S);
}

export const allTopsVisible = (h: Heights) => h.every((row, y) => row.every((v, x) => v === 0 || topVisibility(h, x, y) >= 0.35));

export function createRounds(seed: string, difficulty: DifficultyId = "normal"): Round[] {
  const rng = createRng(`viewpoint:${seed}:${difficulty}`);
  return PLANS[difficulty].map(({ n, maxH, sides }, index) => {
    for (;;) {
      const heights = Array.from({ length: n }, () => Array.from({ length: n }, () => (rng.next() < 0.22 ? 0 : rng.int(1, maxH))));
      if (!allTopsVisible(heights)) continue;
      const side = rng.pick(sides);
      const answer = outline(heights, side);
      const k = answer.join();
      // The trap answers, most tempting first.
      const traps = [[...answer].reverse(), outline(heights, NEXT[side]), nearestRow(heights, side), [...outline(heights, NEXT[side])].reverse()];
      const seen = new Set([k]);
      const wrong: number[][] = [];
      for (const t of traps) {
        if (wrong.length >= 3 || seen.has(t.join())) continue;
        seen.add(t.join());
        wrong.push(t);
      }
      for (let tries = 0; wrong.length < 3 && tries < 40; tries++) {
        const t = [...answer];
        const i = rng.int(0, n - 1);
        t[i] = Math.max(1, Math.min(maxH, t[i]! + rng.pick([-1, 1])));
        if (seen.has(t.join())) continue;
        seen.add(t.join());
        wrong.push(t);
      }
      // The mirror must be a real trap, and the outline not flat.
      if (wrong.length < 3 || [...answer].reverse().join() === k || new Set(answer).size < 2) continue;
      const options = rng.shuffle([answer, ...wrong.slice(0, 3)]);
      return { index, heights, side, options, correct: options.findIndex((o) => o.join() === k), maxH };
    }
  });
}

export const SPEED: SpeedCurve = { max: 150, windowMs: ROUND_MS, fastestMs: 1800, power: 1.6 };

export interface Answer extends RoundOutcome {
  correct: boolean;
  picked: number | null;
  speed: number;
  multiplier: number;
}

export function scoreAnswer(r: Round, picked: number | null, ms: number, streak: number): Answer {
  const correct = picked === r.correct;
  if (!correct) return { correct, picked, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const speed = speedBonus(ms, SPEED);
  const multiplier = comboMultiplier(streak);
  return { correct, picked, speed, multiplier, points: Math.round((100 + speed) * multiplier), quality: 0.5 + 0.5 * (speed / SPEED.max) };
}
