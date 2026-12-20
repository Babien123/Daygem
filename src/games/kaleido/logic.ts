import { createRng, type Rng } from "@/platform/rng";

/**
 * Kaleido: a square board of tiles that is perfectly symmetric, mirrored both ways (early rounds) or
 * turned four ways like a pinwheel (late rounds). Every tile has three partners it must agree with.
 * Exactly one tile breaks the pattern: wrong colour, wrong shape or, hardest, turned the wrong way.
 * Tap it.
 */

export const ROUNDS = 8;

/** 0 empty, 1 quarter disc, 2 triangle, 3 quarter ring, 4 dot. 1-3 sit in a corner; 4 is centred. */
export type Shape = 0 | 1 | 2 | 3 | 4;
export interface Tile {
  shape: Shape;
  /** 0 top left, 1 top right, 2 bottom right, 3 bottom left (only for shapes 1-3, else 0). */
  corner: number;
  color: number;
}
export type Symmetry = "mirror" | "turn";
export type Break = "color" | "shape" | "orient";

export interface Board {
  index: number;
  size: number;
  symmetry: Symmetry;
  tiles: Tile[];
  /** The tile that breaks the pattern, and the three partners that agree with each other. */
  answer: number;
  partners: number[];
  broke: Break;
  colors: number;
  timeMs: number;
}

const SIZES = [6, 6, 6, 8, 8, 8, 8, 8] as const;
const SYMS: readonly Symmetry[] = ["mirror", "mirror", "mirror", "mirror", "mirror", "turn", "turn", "turn"];
const COLORS = [3, 3, 4, 4, 4, 4, 4, 4] as const;
const BREAKS: readonly (readonly Break[])[] = [
  ["color"],
  ["color", "shape"],
  ["shape"],
  ["shape", "orient"],
  ["orient"],
  ["color", "shape"],
  ["shape", "orient"],
  ["orient"],
];
const TIMES = [9000, 9000, 10_000, 12_000, 13_000, 12_000, 13_000, 14_000] as const;

export const oriented = (s: Shape) => s >= 1 && s <= 3;
const norm = (t: Tile): Tile => (t.shape === 0 ? { shape: 0, corner: 0, color: 0 } : oriented(t.shape) ? t : { ...t, corner: 0 });
export const sameTile = (a: Tile, b: Tile) => {
  const x = norm(a);
  const y = norm(b);
  return x.shape === y.shape && x.corner === y.corner && x.color === y.color;
};

// Corner maps: mirror left-right, mirror top-bottom, turn 90° clockwise.
const LR = [1, 0, 3, 2];
const UD = [3, 2, 1, 0];
const ROT = [1, 2, 3, 0];

type Op = (r: number, c: number, t: Tile, n: number) => [number, number, Tile];
const withCorner = (t: Tile, map: readonly number[]): Tile => (oriented(t.shape) ? { ...t, corner: map[t.corner]! } : t);
const id: Op = (r, c, t) => [r, c, t];
const lr: Op = (r, c, t, n) => [r, n - 1 - c, withCorner(t, LR)];
const ud: Op = (r, c, t, n) => [n - 1 - r, c, withCorner(t, UD)];
const both: Op = (r, c, t, n) => [n - 1 - r, n - 1 - c, withCorner(withCorner(t, LR), UD)];
const rot: Op = (r, c, t, n) => [c, n - 1 - r, withCorner(t, ROT)];
const rot2: Op = (r, c, t, n) => {
  const [a, b, u] = rot(r, c, t, n);
  return rot(a, b, u, n);
};
const rot3: Op = (r, c, t, n) => {
  const [a, b, u] = rot2(r, c, t, n);
  return rot(a, b, u, n);
};
const GROUP: Record<Symmetry, Op[]> = { mirror: [id, lr, ud, both], turn: [id, rot, rot2, rot3] };

function randomTile(rng: Rng, colors: number): Tile {
  const shape = rng.pick<Shape>([0, 1, 1, 2, 2, 3, 3, 4]);
  return norm({ shape, corner: rng.int(0, 3), color: rng.int(0, colors - 1) });
}

/** Builds the symmetric board from its top-left quadrant. Returns tiles and, per cell, its orbit (4 cells). */
export function buildSymmetric(quad: readonly Tile[], n: number, sym: Symmetry): { tiles: Tile[]; orbit: number[][] } {
  const h = n / 2;
  const tiles: Tile[] = Array.from({ length: n * n });
  const orbit: number[][] = Array.from({ length: n * n });
  for (let r = 0; r < h; r++)
    for (let c = 0; c < h; c++) {
      const cells: number[] = [];
      for (const op of GROUP[sym]) {
        const [rr, cc, t] = op(r, c, quad[r * h + c]!, n);
        tiles[rr * n + cc] = t;
        cells.push(rr * n + cc);
      }
      for (const cell of cells) orbit[cell] = cells;
    }
  return { tiles, orbit };
}

function breakTile(rng: Rng, t: Tile, kind: Break, colors: number): Tile | null {
  if (kind === "color") {
    if (t.shape === 0) return null;
    return { ...t, color: rng.pick([...Array(colors).keys()].filter((c) => c !== t.color)) };
  }
  if (kind === "shape") {
    if (t.shape === 0) return null;
    const shape = rng.pick<Shape>(([1, 2, 3, 4] as Shape[]).filter((s) => s !== t.shape));
    return norm({ ...t, shape, corner: oriented(t.shape) ? t.corner : rng.int(0, 3) });
  }
  if (!oriented(t.shape)) return null;
  return { ...t, corner: rng.pick([0, 1, 2, 3].filter((c) => c !== t.corner)) };
}

export function createBoards(seed: string): Board[] {
  const rng = createRng(`kaleido:${seed}`);
  return Array.from({ length: ROUNDS }, (_, index) => {
    const n = SIZES[index]!;
    const sym = SYMS[index]!;
    const colors = COLORS[index]!;
    const h = n / 2;
    for (;;) {
      const quad = Array.from({ length: h * h }, () => randomTile(rng, colors));
      // A board needs some substance: not too many empty tiles, every colour used.
      if (quad.filter((t) => t.shape === 0).length > h * h * 0.25) continue;
      if (new Set(quad.filter((t) => t.shape).map((t) => t.color)).size < colors) continue;
      const { tiles, orbit } = buildSymmetric(quad, n, sym);
      const broke = rng.pick(BREAKS[index]!);
      const candidates = rng.shuffle([...tiles.keys()]);
      for (const cell of candidates) {
        const t = breakTile(rng, tiles[cell]!, broke, colors);
        if (!t || sameTile(t, tiles[cell]!)) continue;
        tiles[cell] = t;
        return {
          index,
          size: n,
          symmetry: sym,
          tiles,
          answer: cell,
          partners: orbit[cell]!.filter((c) => c !== cell),
          broke,
          colors,
          timeMs: TIMES[index]!,
        };
      }
    }
  });
}

/** Cells that disagree with what symmetry predicts from the rest of their orbit (used by tests). */
export function brokenCells(b: Pick<Board, "tiles" | "size" | "symmetry">): number[] {
  const n = b.size;
  const h = n / 2;
  const out: number[] = [];
  for (let r = 0; r < h; r++)
    for (let c = 0; c < h; c++) {
      // Map every orbit member back to the quadrant and see which one is the odd one out.
      const ops = GROUP[b.symmetry];
      const back: { cell: number; tile: Tile }[] = ops.map((op) => {
        const [rr, cc] = op(r, c, { shape: 0, corner: 0, color: 0 }, n);
        const cell = rr * n + cc;
        // Undo the op on the tile: every op applied three times is its own inverse (mirrors and quarter turns).
        let t = b.tiles[cell]!;
        for (let k = 0; k < 3; k++) t = op(0, 0, t, n)[2];
        return { cell, tile: t };
      });
      for (const x of back) {
        const agree = back.filter((y) => sameTile(x.tile, y.tile)).length;
        if (agree === 1 && back.filter((y) => y !== x).every((y) => sameTile(y.tile, back.find((z) => z !== x)!.tile))) out.push(x.cell);
      }
    }
  return out;
}
