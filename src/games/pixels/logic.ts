import type { HueId } from "@/components/play/palette";
import { createRng, type Rng } from "@/platform/rng";
import type { DifficultyId } from "@/platform/types";
import { type PuzzleScore, scorePuzzle } from "@/games/kit/logic-score";
import { type Picture, PICTURES_10, PICTURES_8 } from "./pictures";

/**
 * Pixels: a nonogram. The numbers beside each row and above each column are the runs of
 * filled pixels in that line, in order. Every puzzle here is solvable one line at a time
 * (checked by `lineSolve`), so it never needs a guess, and its solution is therefore unique.
 * Small boards are generated mirror-symmetric "critters"; the last board is a hand-drawn picture.
 */

export const SIZES_BY: Record<DifficultyId, number[]> = { easy: [5, 5, 6], normal: [5, 7, 8], hard: [7, 8, 10] };
/** What a finished critter turns into: hues that stand out from the ice blue board. */
const PALETTE: readonly HueId[] = ["lime", "violet", "orange", "orchid", "pink", "gold", "ember"];

export interface Puzzle {
  n: number;
  /** 1 = filled, row-major. */
  cells: number[];
  rows: number[][];
  cols: number[][];
  color: HueId;
  /** "a rocket" for hand-drawn pictures, null for generated ones. */
  name: string | null;
}

export const runsOf = (line: readonly number[]): number[] => {
  const out: number[] = [];
  let k = 0;
  for (const v of line) {
    if (v === 1) k++;
    else if (k) {
      out.push(k);
      k = 0;
    }
  }
  if (k) out.push(k);
  return out;
};

export const rowLine = (g: readonly number[], n: number, r: number) => g.slice(r * n, r * n + n);
export const colLine = (g: readonly number[], n: number, c: number) => Array.from({ length: n }, (_, r) => g[r * n + c]!);

/**
 * One line: given known cells (-1 unknown, 0 empty, 1 filled) and its runs, returns the cells
 * that every legal placement agrees on (others stay -1), or null if no placement fits.
 */
export function solveLine(line: readonly number[], runs: readonly number[]): number[] | null {
  const n = line.length;
  const canFill = Array<boolean>(n).fill(false);
  const canEmpty = Array<boolean>(n).fill(false);
  const cur = Array<number>(n).fill(0);
  let any = false;
  const minRest: number[] = [];
  for (let i = runs.length - 1, acc = 0; i >= 0; i--) {
    acc += runs[i]! + (i < runs.length - 1 ? 1 : 0);
    minRest[i] = acc;
  }
  const go = (ri: number, pos: number) => {
    if (ri === runs.length) {
      for (let i = pos; i < n; i++) if (line[i] === 1) return;
      any = true;
      for (let i = 0; i < n; i++) {
        const v = i < pos ? cur[i]! : 0;
        if (v) canFill[i] = true;
        else canEmpty[i] = true;
      }
      return;
    }
    const len = runs[ri]!;
    const last = n - minRest[ri]!;
    for (let s = pos; s <= last; s++) {
      if (s > pos && line[s - 1] === 1) break; // can't leave a filled cell behind
      let ok = true;
      for (let i = s; i < s + len; i++) if (line[i] === 0) ok = false;
      if (s + len < n && line[s + len] === 1) ok = false;
      if (!ok) continue;
      for (let i = pos; i < s; i++) cur[i] = 0;
      for (let i = s; i < s + len; i++) cur[i] = 1;
      if (s + len < n) cur[s + len] = 0;
      go(ri + 1, Math.min(n, s + len + 1));
    }
  };
  go(0, 0);
  if (!any) return null;
  return Array.from({ length: n }, (_, i) => (canFill[i] && !canEmpty[i] ? 1 : canEmpty[i] && !canFill[i] ? 0 : -1));
}

/** Solves line by line until stuck. Returns the grid (-1 where unknown) or null on a contradiction. */
export function lineSolve(n: number, rows: readonly number[][], cols: readonly number[][]): number[] | null {
  const g = Array<number>(n * n).fill(-1);
  for (let changed = true; changed; ) {
    changed = false;
    for (let r = 0; r < n; r++) {
      const res = solveLine(rowLine(g, n, r), rows[r]!);
      if (!res) return null;
      res.forEach((v, c) => {
        if (v !== -1 && g[r * n + c] === -1) {
          g[r * n + c] = v;
          changed = true;
        }
      });
    }
    for (let c = 0; c < n; c++) {
      const res = solveLine(colLine(g, n, c), cols[c]!);
      if (!res) return null;
      res.forEach((v, r) => {
        if (v !== -1 && g[r * n + c] === -1) {
          g[r * n + c] = v;
          changed = true;
        }
      });
    }
  }
  return g;
}

export function cluesOf(n: number, cells: readonly number[]) {
  return {
    rows: Array.from({ length: n }, (_, r) => runsOf(rowLine(cells, n, r))),
    cols: Array.from({ length: n }, (_, c) => runsOf(colLine(cells, n, c))),
  };
}

export function isLineSolvable(n: number, cells: readonly number[]): boolean {
  const { rows, cols } = cluesOf(n, cells);
  const g = lineSolve(n, rows, cols);
  return !!g && g.every((v, i) => v === cells[i]);
}

export function pictureCells(p: Picture): number[] {
  return p.rows.flatMap((row) => [...row].map((ch) => (ch === "#" ? 1 : 0)));
}

/** A mirror-symmetric blob: random noise on the left half, mirrored, then smoothed once. */
function critter(n: number, rng: Rng): number[] {
  const half = Math.ceil(n / 2);
  const g = Array<number>(n * n).fill(0);
  for (let r = 0; r < n; r++)
    for (let c = 0; c < half; c++) {
      const edge = c === 0 ? 0.42 : 0.6;
      const v = rng.next() < edge ? 1 : 0;
      g[r * n + c] = v;
      g[r * n + (n - 1 - c)] = v;
    }
  // One pass of smoothing so it reads as a shape, not static.
  const out = [...g];
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) {
      let around = 0;
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
        const rr = r + dr;
        const cc = c + dc;
        if (rr >= 0 && cc >= 0 && rr < n && cc < n) around += g[rr * n + cc]!;
      }
      if (g[r * n + c] && around === 0) out[r * n + c] = 0;
      if (!g[r * n + c] && around >= 4) out[r * n + c] = 1;
    }
  return out;
}

function goodShape(n: number, cells: readonly number[]): boolean {
  const filled = cells.reduce((a, b) => a + b, 0);
  if (filled < n * n * 0.42 || filled > n * n * 0.72) return false;
  for (let i = 0; i < n; i++) {
    if (!rowLine(cells, n, i).includes(1) || !colLine(cells, n, i).includes(1)) return false;
  }
  return true;
}

function make(n: number, cells: number[], color: HueId, name: string | null): Puzzle {
  const { rows, cols } = cluesOf(n, cells);
  return { n, cells, rows, cols, color, name };
}

export function createPuzzles(seed: string, difficulty: DifficultyId = "normal"): Puzzle[] {
  const rng = createRng(`pixels:${difficulty}:${seed}`);
  const sizes = SIZES_BY[difficulty];
  const colors = rng.shuffle(PALETTE);
  return sizes.map((n, k) => {
    const last = k === sizes.length - 1;
    const pool = last ? (n === 8 ? PICTURES_8 : n === 10 ? PICTURES_10 : []) : [];
    if (pool.length) {
      for (const pic of rng.shuffle(pool)) {
        let cells = pictureCells(pic);
        if (rng.next() < 0.5) cells = cells.map((_, i) => cells[Math.floor(i / n) * n + (n - 1 - (i % n))]!);
        if (isLineSolvable(n, cells)) return make(n, cells, pic.color, pic.name);
      }
    }
    for (let tries = 0; ; tries++) {
      const cells = critter(n, rng);
      if ((goodShape(n, cells) || tries > 200) && isLineSolvable(n, cells)) return make(n, cells, colors[k % colors.length]!, null);
    }
  });
}

export const parMs = (n: number) => n * n * 1500;
export const MISTAKE_COST = 40;

export function scorePixels(n: number, solved: boolean, ms: number, mistakes: number): PuzzleScore {
  return scorePuzzle({ solved, ms, parMs: parMs(n), mistakes, mistakeCost: MISTAKE_COST });
}

/** Cell marks in play: 0 blank, 1 filled, 2 marked ✕, 3 a wrong fill (shown as a red ✕). */
export type Mark = 0 | 1 | 2 | 3;

/** True when every filled pixel of the line is filled in. */
export function lineDone(p: Puzzle, marks: readonly Mark[], isRow: boolean, k: number): boolean {
  const n = p.n;
  for (let j = 0; j < n; j++) {
    const i = isRow ? k * n + j : j * n + k;
    if (p.cells[i] === 1 && marks[i] !== 1) return false;
  }
  return true;
}
