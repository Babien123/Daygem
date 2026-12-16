import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Turn: two shapes. Is the right one the same shape turned, or its mirror image?
 * Shapes are random polyominoes that are always chiral (a mirror can never be turned into the original),
 * so every card has exactly one right answer.
 */

export const TIME_MS = 45_000;
export type Cell = [number, number];

export interface Card {
  index: number;
  cells: Cell[];
  mirrored: boolean;
  /** rotation of the right shape in degrees */
  angle: number;
  /** rotation of the left (reference) shape */
  baseAngle: number;
}

const norm = (cells: Cell[]): string => {
  const mx = Math.min(...cells.map((c) => c[0]));
  const my = Math.min(...cells.map((c) => c[1]));
  return cells
    .map(([x, y]) => [x - mx, y - my] as Cell)
    .sort((a, b) => a[0] - b[0] || a[1] - b[1])
    .map((c) => c.join(","))
    .join(";");
};
const rot90 = (cells: Cell[]): Cell[] => cells.map(([x, y]) => [-y, x]);
const flip = (cells: Cell[]): Cell[] => cells.map(([x, y]) => [-x, y]);

export function isChiral(cells: Cell[]): boolean {
  const forms = new Set<string>();
  let c = cells;
  for (let i = 0; i < 4; i++) {
    forms.add(norm(c));
    c = rot90(c);
  }
  let m = flip(cells);
  for (let i = 0; i < 4; i++) {
    if (forms.has(norm(m))) return false;
    m = rot90(m);
  }
  return true;
}

function grow(rng: Rng, n: number): Cell[] {
  const cells: Cell[] = [[0, 0]];
  const has = (x: number, y: number) => cells.some((c) => c[0] === x && c[1] === y);
  while (cells.length < n) {
    const [x, y] = rng.pick(cells);
    const [dx, dy] = rng.pick<Cell>([[1, 0], [-1, 0], [0, 1], [0, -1]]);
    if (!has(x + dx, y + dy)) cells.push([x + dx, y + dy]);
  }
  return cells;
}

export function createCards(seed: string, count = 60): Card[] {
  const rng = createRng(`turn:${seed}`);
  return Array.from({ length: count }, (_, index) => {
    const n = index < 6 ? 5 : index < 16 ? 6 : 7;
    let cells = grow(rng, n);
    while (!isChiral(cells)) cells = grow(rng, n);
    // Early cards turn by right angles; later any angle.
    const step = index < 8 ? 90 : 30;
    const baseAngle = rng.int(0, 360 / step - 1) * step;
    let angle = baseAngle;
    while (Math.abs(angle - baseAngle) % 360 < 60) angle = rng.int(0, 360 / step - 1) * step;
    return { index, cells, mirrored: rng.next() < 0.5, angle, baseAngle };
  });
}

export const SPEED: SpeedCurve = { max: 60, windowMs: 4000, fastestMs: 600, power: 1.5 };

export interface Pick extends RoundOutcome {
  correct: boolean;
}

/** 40 per right call plus up to 60 for speed, times the combo. */
export function scorePick(card: Card, saidMirror: boolean, ms: number, streak: number): Pick {
  const correct = saidMirror === card.mirrored;
  if (!correct) return { correct, points: 0, quality: 0 };
  return { correct, points: Math.round((40 + speedBonus(ms, SPEED)) * comboMultiplier(streak)), quality: 1 - Math.min(1, ms / 4000) };
}

/** Cells centred on their bounding box (for drawing). */
export function centred(cells: Cell[], mirrored: boolean): Cell[] {
  const c = mirrored ? flip(cells) : cells;
  const xs = c.map((p) => p[0]);
  const ys = c.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs) + 1) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys) + 1) / 2;
  return c.map(([x, y]) => [x - cx, y - cy]);
}
