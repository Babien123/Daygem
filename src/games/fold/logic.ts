import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Fold: a square sheet is folded in half (once or twice) and a hole is punched through.
 * Which pattern do you see when it's unfolded? Four options, one right.
 * Paper is an N x N grid of cells; folds are always along the current centre line.
 */

export const N = 4;
export const ROUNDS = 8;
export const ROUND_MS = 20_000;

export type FoldDir = "left" | "right" | "up" | "down"; // the side that moves: "left" folds the left half over onto the right
export interface Region {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface FoldStep {
  dir: FoldDir;
  before: Region;
  after: Region;
  /** the half that flips over */
  flap: Region;
  /** axis position in cells (x for left/right, y for up/down) */
  axis: number;
}
export interface Puzzle {
  index: number;
  folds: FoldStep[];
  punched: number[]; // cell indices in the folded region (full-sheet coordinates)
  answer: number[]; // unfolded holes, sorted
  options: number[][]; // 4 hole sets, includes answer
  correct: number; // index of answer in options
}

const cell = (x: number, y: number) => y * N + x;
const xy = (c: number) => [c % N, Math.floor(c / N)] as const;
const key = (s: readonly number[]) => [...s].sort((a, b) => a - b).join(",");

export function applyFold(r: Region, dir: FoldDir): FoldStep {
  if (dir === "left" || dir === "right") {
    const half = r.w / 2;
    const axis = r.x + half;
    const flap = dir === "left" ? { ...r, w: half } : { ...r, x: axis, w: half };
    const after = dir === "left" ? { ...r, x: axis, w: half } : { ...r, w: half };
    return { dir, before: r, after, flap, axis };
  }
  const half = r.h / 2;
  const axis = r.y + half;
  const flap = dir === "up" ? { ...r, y: axis, h: half } : { ...r, h: half };
  const after = dir === "up" ? { ...r, h: half } : { ...r, y: axis, h: half };
  return { dir, before: r, after, flap, axis };
}

/** Mirror a cell across a fold axis. */
function mirror(c: number, f: FoldStep): number {
  const [x, y] = xy(c);
  if (f.dir === "left" || f.dir === "right") return cell(2 * f.axis - 1 - x, y);
  return cell(x, 2 * f.axis - 1 - y);
}

export function unfold(punched: readonly number[], folds: readonly FoldStep[]): number[] {
  let holes = new Set(punched);
  for (const f of [...folds].reverse()) holes = new Set([...holes, ...[...holes].map((c) => mirror(c, f))]);
  return [...holes].sort((a, b) => a - b);
}

function cellsIn(r: Region): number[] {
  const out: number[] = [];
  for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) out.push(cell(x, y));
  return out;
}

export function createPuzzles(seed: string): Puzzle[] {
  const rng = createRng(`fold:${seed}`);
  const full: Region = { x: 0, y: 0, w: N, h: N };
  return Array.from({ length: ROUNDS }, (_, index) => {
    const twoFolds = index >= 2;
    const twoHoles = index >= 6;
    for (;;) {
      const first = rng.pick<FoldDir>(["left", "right", "up", "down"]);
      const folds = [applyFold(full, first)];
      if (twoFolds) {
        const vertical = first === "left" || first === "right";
        const second = rng.pick<FoldDir>(vertical ? ["up", "down"] : ["left", "right"]);
        folds.push(applyFold(folds[0]!.after, second));
      }
      const region = folds[folds.length - 1]!.after;
      const punched = rng.shuffle(cellsIn(region)).slice(0, twoHoles ? 2 : 1);
      const answer = unfold(punched, folds);

      // Plausible mistakes: forgetting a fold, mirroring the wrong way, a hole one cell off.
      const candidates: number[][] = [];
      candidates.push(unfold(punched, folds.slice(1)));
      candidates.push(unfold(punched, folds.slice(0, -1)));
      const wrongAxis = folds.map((f) => applyFold(f.before, f.dir === "left" || f.dir === "right" ? (f.dir === "left" ? "up" : "down") : f.dir === "up" ? "left" : "right"));
      candidates.push(unfold(punched, wrongAxis).filter((c) => c >= 0 && c < N * N));
      for (const p of punched) {
        const [x, y] = xy(p);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx!;
          const ny = y + dy!;
          if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
          candidates.push(unfold(punched.map((q) => (q === p ? cell(nx, ny) : q)), folds));
        }
      }
      // A mirrored-diagonal version of the answer.
      candidates.push(answer.map((c) => cell(xy(c)[1], xy(c)[0])).sort((a, b) => a - b));

      const seen = new Set([key(answer)]);
      const distractors: number[][] = [];
      for (const c of rng.shuffle(candidates.slice(0, 3)).concat(rng.shuffle(candidates.slice(3)))) {
        if (c.length === 0 || seen.has(key(c))) continue;
        seen.add(key(c));
        distractors.push(c);
        if (distractors.length === 3) break;
      }
      if (distractors.length < 3) continue;
      const options = rng.shuffle([answer, ...distractors]);
      const correct = options.findIndex((o) => key(o) === key(answer));
      return { index, folds, punched, answer, options, correct };
    }
  });
}

export const SPEED: SpeedCurve = { max: 150, windowMs: ROUND_MS, fastestMs: 2500, power: 1.8 };

export interface Answer extends RoundOutcome {
  correct: boolean;
  picked: number | null;
  speed: number;
  multiplier: number;
}

export function scoreAnswer(p: Puzzle, picked: number | null, ms: number, streak: number): Answer {
  const correct = picked === p.correct;
  if (!correct) return { correct, picked, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const speed = speedBonus(ms, SPEED);
  const multiplier = comboMultiplier(streak);
  return { correct, picked, speed, multiplier, points: Math.round((100 + speed) * multiplier), quality: 0.5 + 0.5 * (speed / SPEED.max) };
}
