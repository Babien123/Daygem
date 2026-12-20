import { createRng, type Rng } from "@/platform/rng";
import type { DifficultyId, RoundOutcome } from "@/platform/types";

/**
 * Inlay: a dark silhouette and a tray of flat pieces. Drag every piece into the silhouette so it is
 * filled exactly. Pieces can be turned (never flipped); every puzzle is cut from a real tiling, so
 * at least one solution always exists, and any full fill counts.
 */

export type Cell = readonly [number, number];
export interface Piece {
  id: number;
  /** Cells as shown in the tray at the start (already turned away from the solution). */
  cells: Cell[];
  /** How many quarter turns the solution sits away from the tray shape. */
  turns: number;
  /** Where the solution puts it: the solution's cells on the board. */
  home: Cell[];
}
export interface Puzzle {
  index: number;
  cols: number;
  rows: number;
  /** Silhouette cells as "x,y" keys, sorted. */
  shape: string[];
  pieces: Piece[];
  ms: number;
}

export const PUZZLES = 5;
export const PLANS: Record<DifficultyId, { cols: number; rows: number; sizes: number[] }[]> = {
  easy: [
    { cols: 4, rows: 4, sizes: [3, 4, 4] },
    { cols: 5, rows: 4, sizes: [3, 4, 4] },
    { cols: 5, rows: 4, sizes: [4, 4, 4] },
    { cols: 5, rows: 5, sizes: [3, 4, 4, 4] },
    { cols: 5, rows: 5, sizes: [4, 4, 4, 4] },
  ],
  normal: [
    { cols: 5, rows: 4, sizes: [3, 4, 4, 4] },
    { cols: 5, rows: 5, sizes: [4, 4, 4, 5] },
    { cols: 5, rows: 5, sizes: [3, 4, 4, 5, 5] },
    { cols: 6, rows: 5, sizes: [4, 4, 5, 5, 4] },
    { cols: 6, rows: 5, sizes: [4, 4, 4, 5, 5, 3] },
  ],
  hard: [
    { cols: 5, rows: 5, sizes: [4, 4, 5, 5] },
    { cols: 6, rows: 5, sizes: [4, 5, 5, 5, 4] },
    { cols: 6, rows: 5, sizes: [4, 4, 5, 5, 5, 3] },
    { cols: 6, rows: 6, sizes: [4, 5, 5, 5, 5, 4] },
    { cols: 6, rows: 6, sizes: [4, 4, 5, 5, 5, 5, 4] },
  ],
};

export const key = (x: number, y: number) => `${x},${y}`;
const N4: Cell[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** Shift cells so the smallest x and y are 0, sorted row by row. */
export function normalize(cells: readonly Cell[]): Cell[] {
  const mx = Math.min(...cells.map((c) => c[0]));
  const my = Math.min(...cells.map((c) => c[1]));
  return cells.map(([x, y]) => [x - mx, y - my] as Cell).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
}

/** A quarter turn clockwise (screen coordinates, y down), normalized. */
export const rotate = (cells: readonly Cell[]): Cell[] => normalize(cells.map(([x, y]) => [-y, x] as Cell));
export function rotateN(cells: readonly Cell[], n: number): Cell[] {
  let c = normalize(cells);
  for (let i = 0; i < ((n % 4) + 4) % 4; i++) c = rotate(c);
  return c;
}
export const shapeKey = (cells: readonly Cell[]) => normalize(cells).map(([x, y]) => key(x, y)).join(" ");
export const sizeOf = (cells: readonly Cell[]) => [Math.max(...cells.map((c) => c[0])) + 1, Math.max(...cells.map((c) => c[1])) + 1] as const;

/** Grows pieces one after another, each touching what is already there. */
function tile(rng: Rng, cols: number, rows: number, sizes: number[]): Cell[][] | null {
  const taken = new Set<string>();
  const pieces: Cell[][] = [];
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < cols && y < rows;
  for (const size of sizes) {
    let start: Cell;
    if (!pieces.length) start = [rng.int(1, cols - 2), rng.int(1, rows - 2)];
    else {
      const edge: Cell[] = [];
      for (const k of taken) {
        const [x, y] = k.split(",").map(Number) as [number, number];
        for (const [dx, dy] of N4) if (inside(x + dx, y + dy) && !taken.has(key(x + dx, y + dy))) edge.push([x + dx, y + dy]);
      }
      if (!edge.length) return null;
      start = rng.pick(edge);
    }
    const piece: Cell[] = [start];
    const mine = new Set([key(...start)]);
    while (piece.length < size) {
      const opts: Cell[] = [];
      for (const [x, y] of piece)
        for (const [dx, dy] of N4) {
          const k = key(x + dx, y + dy);
          if (inside(x + dx, y + dy) && !taken.has(k) && !mine.has(k)) opts.push([x + dx, y + dy]);
        }
      if (!opts.length) return null;
      const c = rng.pick(opts);
      piece.push(c);
      mine.add(key(...c));
    }
    for (const k of mine) taken.add(k);
    pieces.push(piece);
  }
  return pieces;
}

/** Shape quality: not a plain rectangle, no 1-wide line pieces (dull), and pieces varied. */
function good(pieces: Cell[][], cols: number, rows: number): boolean {
  const all = pieces.flat();
  const [w, h] = sizeOf(normalize(all));
  // A silhouette with real bays and bumps, not a near-rectangle: at least 4 notches (fewer on tiny boards).
  if (w * h - all.length < Math.min(4, Math.ceil(0.18 * w * h))) return false;
  if (w < cols - 1 || h < rows - 1) return false;
  const lines = pieces.filter((p) => {
    const [pw, ph] = sizeOf(normalize(p));
    return pw === 1 || ph === 1;
  }).length;
  if (lines > 1) return false;
  // At most one repeated shape.
  return new Set(pieces.map((p) => canon(p))).size >= pieces.length - 1;
}

/** The same key for a piece however it is turned. */
export const canon = (cells: readonly Cell[]) => [0, 1, 2, 3].map((n) => shapeKey(rotateN(cells, n))).sort()[0]!;

export function createPuzzles(seed: string, difficulty: DifficultyId = "normal"): Puzzle[] {
  const rng = createRng(`inlay:${seed}:${difficulty}`);
  return PLANS[difficulty].map((plan, index) => {
    for (let attempt = 0; ; attempt++) {
      const sizes = rng.shuffle(plan.sizes);
      const pieces = tile(rng, plan.cols, plan.rows, sizes);
      if (!pieces || (attempt < 300 && !good(pieces, plan.cols, plan.rows))) continue;
      const all = normalize(pieces.flat());
      const mx = Math.min(...pieces.flat().map((c) => c[0]));
      const my = Math.min(...pieces.flat().map((c) => c[1]));
      const [cols, rows] = sizeOf(all);
      const shape = all.map(([x, y]) => key(x, y)).sort();
      const out: Piece[] = rng.shuffle(pieces).map((p, id) => {
        const home = p.map(([x, y]) => [x - mx, y - my] as Cell);
        // Turn it away from its home, unless it looks the same every way round.
        const symmetric = shapeKey(rotateN(home, 1)) === shapeKey(home);
        const turns = symmetric ? 0 : rng.int(1, 3);
        return { id, cells: rotateN(home, 4 - turns), turns, home };
      });
      const cells = shape.length;
      return { index, cols, rows, shape, pieces: out, ms: Math.round((20 + cells * 2.6) * 1000) };
    }
  });
}

/** Where a piece would land with its (0,0) cell at (ox, oy), or null when it does not fit. */
export function fit(shape: ReadonlySet<string>, used: ReadonlyMap<string, number>, cells: readonly Cell[], ox: number, oy: number, self = -1): string[] | null {
  const out: string[] = [];
  for (const [x, y] of cells) {
    const k = key(x + ox, y + oy);
    if (!shape.has(k)) return null;
    const by = used.get(k);
    if (by !== undefined && by !== self) return null;
    out.push(k);
  }
  return out;
}

export interface Result extends RoundOutcome {
  solved: boolean;
  filled: number;
  speed: number;
  multiplier: number;
}

export const SOLVE_POINTS = 120;
export const SPEED_MAX = 80;

/** Solved: 120 plus up to 80 for speed, times the combo. Out of time: up to 60 for the share filled. */
export function scorePuzzle(p: Puzzle, filled: number, ms: number, streak: number): Result {
  const total = p.shape.length;
  if (filled < total) {
    const points = Math.round((60 * filled) / total);
    return { solved: false, filled, speed: 0, multiplier: 1, points, quality: (0.4 * filled) / total };
  }
  const t = Math.min(1, Math.max(0, ms) / p.ms);
  const speed = Math.round(SPEED_MAX * (1 - t) ** 1.4);
  const multiplier = Math.min(1.4, 1 + 0.1 * streak);
  return { solved: true, filled, speed, multiplier, points: Math.round((SOLVE_POINTS + speed) * multiplier), quality: 0.5 + 0.5 * (speed / SPEED_MAX) };
}
