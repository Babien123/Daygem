import { comboMultiplier, speedBonus } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Rewind: backward span with a twist. A token makes a run of hops on a grid; you undo them in
 * reverse order, each in the opposite direction, so it walks home the exact way it came.
 */

export const SIZE = 5;
export const LIVES = 3;
export const LENGTHS = [3, 4, 5, 6, 6, 7, 8, 9, 10, 11, 12] as const;
/** From this level index on, the arrow tape is hidden while watching. */
export const TAPELESS_FROM = 4;

export type Dir = "up" | "down" | "left" | "right";
export const DIRS: readonly Dir[] = ["up", "down", "left", "right"];
export const DELTA: Record<Dir, [number, number]> = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] };
export const OPPOSITE: Record<Dir, Dir> = { up: "down", down: "up", left: "right", right: "left" };

export interface Route {
  index: number;
  start: [number, number];
  moves: Dir[];
  /** Cells visited, start first. */
  cells: [number, number][];
  hopMs: number;
  tape: boolean;
}

/** The answer: the hops backwards, each one reversed. */
export const rewindOf = (moves: readonly Dir[]): Dir[] => [...moves].reverse().map((d) => OPPOSITE[d]);

export function cellsOf(start: [number, number], moves: readonly Dir[]): [number, number][] {
  const out: [number, number][] = [start];
  for (const m of moves) {
    const [r, c] = out[out.length - 1]!;
    out.push([r + DELTA[m][0], c + DELTA[m][1]]);
  }
  return out;
}

/** routes[level][try] */
export function createRoutes(seed: string): Route[][] {
  const rng = createRng(`rewind:${seed}`);
  return LENGTHS.map((len, index) =>
    Array.from({ length: LIVES }, () => {
      for (;;) {
        const start: [number, number] = [rng.int(0, SIZE - 1), rng.int(0, SIZE - 1)];
        const moves: Dir[] = [];
        let [r, c] = start;
        let stuck = false;
        while (moves.length < len) {
          const prev = moves[moves.length - 1];
          const ok = DIRS.filter((d) => {
            const nr = r + DELTA[d][0];
            const nc = c + DELTA[d][1];
            // Never straight back: that hop would undo itself.
            return nr >= 0 && nc >= 0 && nr < SIZE && nc < SIZE && (!prev || d !== OPPOSITE[prev]);
          });
          if (!ok.length) {
            stuck = true;
            break;
          }
          // Mild preference for turning, so routes aren't long straight lines.
          const turns = ok.filter((d) => d !== prev);
          const d = turns.length && rng.next() < 0.7 ? rng.pick(turns) : rng.pick(ok);
          moves.push(d);
          r += DELTA[d][0];
          c += DELTA[d][1];
        }
        if (stuck) continue;
        // Ending at home would make the end look like a fresh start: avoid it.
        if (r === start[0] && c === start[1]) continue;
        return { index, start, moves, cells: cellsOf(start, moves), hopMs: Math.max(360, 620 - index * 26), tape: index < TAPELESS_FROM };
      }
    }),
  );
}

export interface Attempt extends RoundOutcome {
  len: number;
  clean: boolean;
  base: number;
  speed: number;
  multiplier: number;
}

export const basePoints = (len: number) => 100 + 20 * (len - 3);

export function scoreRewind(len: number, inputMs: number, streak: number): Attempt {
  const base = basePoints(len);
  const speed = speedBonus(inputMs, { max: 40 + 6 * len, windowMs: 1000 * len, fastestMs: 200 * len, power: 1.5 });
  const multiplier = comboMultiplier(streak);
  return { len, clean: true, base, speed, multiplier, points: Math.round((base + speed) * multiplier), quality: 1 };
}

export function failedRewind(len: number, reached: number): Attempt {
  return { len, clean: false, base: 0, speed: 0, multiplier: 1, points: 0, quality: Math.min(0.5, reached / len / 2) };
}
