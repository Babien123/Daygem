import { type GlyphColour, type GlyphShape } from "@/games/kit/memory-glyphs";
import { comboMultiplier } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Spin: a board of symbols shows for a moment, the tiles turn face down, and then the whole board
 * turns: a quarter turn, a half turn, a mirror flip, later two or three moves in a row. Then
 * tap where each symbol has ended up. It is spatial memory with a twist you have to follow.
 */

export type Move = "cw" | "ccw" | "half" | "flip";
export const MOVE_LABEL: Record<Move, string> = { cw: "Quarter turn right", ccw: "Quarter turn left", half: "Half turn", flip: "Mirror flip" };
/** The CSS transform each move animates to. */
export const MOVE_CSS: Record<Move, string> = { cw: "rotate(90deg)", ccw: "rotate(-90deg)", half: "rotate(180deg)", flip: "scaleX(-1)" };

export const SHAPES: readonly GlyphShape[] = ["star", "heart", "moon", "bolt", "drop", "triangle", "circle", "diamond"];
export const COLOURS: readonly GlyphColour[] = ["yellow", "red", "blue", "orange", "green", "purple", "pink"];

export interface Item {
  shape: GlyphShape;
  colour: GlyphColour;
}

export interface Board {
  index: number;
  size: number;
  /** Cells before the moves, row by row. */
  cells: (Item | null)[];
  moves: Move[];
  /** Cells after every move. */
  after: (Item | null)[];
  /** Where each start cell ends up. */
  map: number[];
  /** Start cells asked about, in order; their answers are map[cell]. */
  asks: number[];
  showMs: number;
}

/** One move applied to a cell index on a size × size board. */
export function moveCell(cell: number, size: number, m: Move): number {
  const r = Math.floor(cell / size);
  const c = cell % size;
  const n = size - 1;
  if (m === "cw") return c * size + (n - r);
  if (m === "ccw") return (n - c) * size + r;
  if (m === "half") return (n - r) * size + (n - c);
  return r * size + (n - c);
}

export function applyMoves(cell: number, size: number, moves: readonly Move[]): number {
  return moves.reduce((x, m) => moveCell(x, size, m), cell);
}

interface Spec {
  size: number;
  items: number;
  asks: number;
  /** Pools for each move in order. */
  moves: readonly (readonly Move[])[];
  showMs: number;
}

export const PLAN: readonly Spec[] = [
  { size: 3, items: 3, asks: 2, moves: [["cw", "ccw"]], showMs: 3200 },
  { size: 3, items: 3, asks: 2, moves: [["half"]], showMs: 3000 },
  { size: 3, items: 4, asks: 3, moves: [["flip"]], showMs: 3200 },
  { size: 3, items: 4, asks: 3, moves: [["cw", "ccw"], ["flip"]], showMs: 3200 },
  { size: 4, items: 4, asks: 3, moves: [["cw", "ccw", "half"]], showMs: 3600 },
  { size: 4, items: 5, asks: 3, moves: [["cw", "ccw"], ["cw", "ccw", "flip"]], showMs: 3800 },
  { size: 4, items: 5, asks: 4, moves: [["half", "flip"], ["cw", "ccw"]], showMs: 3800 },
  { size: 4, items: 6, asks: 4, moves: [["cw", "ccw"], ["flip"], ["cw", "ccw", "half"]], showMs: 4000 },
];

/** True when the moves leave every cell where it started (no point asking). */
const isIdentity = (size: number, moves: readonly Move[]) => [...Array(size * size).keys()].every((c) => applyMoves(c, size, moves) === c);

export function createBoards(seed: string): Board[] {
  const rng = createRng(`spin:${seed}`);
  return PLAN.map((spec, index) => {
    const { size } = spec;
    const total = size * size;
    let moves: Move[];
    do moves = spec.moves.map((pool) => rng.pick(pool));
    while (isIdentity(size, moves) || moves.some((m, i) => i > 0 && m === moves[i - 1] && m !== "cw" && m !== "ccw"));
    const map = [...Array(total).keys()].map((c) => applyMoves(c, size, moves));
    // Symbols go on cells that move (the centre of a 3×3 never moves, so it stays empty), all different.
    const movable = [...Array(total).keys()].filter((c) => map[c] !== c);
    const places = rng.shuffle(movable).slice(0, spec.items);
    const shapes = rng.shuffle(SHAPES);
    const colours = rng.shuffle(COLOURS);
    const cells: (Item | null)[] = Array(total).fill(null);
    places.forEach((p, k) => (cells[p] = { shape: shapes[k]!, colour: colours[k % colours.length]! }));
    const after: (Item | null)[] = Array(total).fill(null);
    cells.forEach((it, c) => {
      if (it) after[map[c]!] = it;
    });
    const asks = rng.shuffle(places).slice(0, spec.asks);
    return { index, size, cells, moves, after, map, asks, showMs: spec.showMs };
  });
}

export interface Tap extends RoundOutcome {
  right: boolean;
  multiplier: number;
  tapped: number;
}

export const BASE = 100;
/** Bonus for finding every symbol on a board. */
export const CLEAN_BONUS = 80;

export function scoreTap(board: Board, ask: number, tapped: number, streak: number): Tap {
  const right = board.map[ask] === tapped;
  if (!right) {
    // Where it was before the turn: a common slip, still a miss.
    return { right, multiplier: 1, points: 0, quality: 0, tapped };
  }
  const multiplier = comboMultiplier(streak);
  return { right, multiplier, points: Math.round(BASE * multiplier), quality: 1, tapped };
}

/** The corner marker of the board (start: top left) after the moves, so the board's orientation stays visible. */
export function cornerAfter(board: Board): number {
  return board.map[0]!;
}
