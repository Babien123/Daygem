import { comboMultiplier, speedBonus } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";

/*
 * Same Same: two little arrangements of shapes. Identical, or is one thing different?
 * Answer fast: 45 seconds, combo for answers in a row, a wrong call costs 3 seconds.
 * The arrangements get busier and the changes subtler: first a whole shape missing or a
 * new colour, later a small nudge or a quarter turn.
 *
 * Fair on dim phones: five colours far apart, shapes at least 15% of the panel, nudges of
 * at least 11% of the panel, turns of 90 degrees on shapes that look different when turned.
 */

export const GAME_MS = 45_000;
export const PENALTY_MS = 3_000;
export const CARDS = 60;

export const SHAPES = ["circle", "square", "triangle", "plus", "ring", "bar"] as const;
export const COLORS = ["#ef5350", "#f5c542", "#46c07a", "#4d8ff0", "#eeeae0"] as const;
export type Change = "color" | "shape" | "missing" | "extra" | "move" | "turn";

export interface Item {
  id: number;
  shape: number;
  color: number;
  x: number;
  y: number;
  /** size, in % of the panel */
  r: number;
  rot: number;
}

export interface Card {
  left: Item[];
  right: Item[];
  same: boolean;
  change: Change | null;
  /** where the change is, in % of the panel (for the reveal ring) */
  at: { x: number; y: number; r: number } | null;
}

const TURNABLE = [2, 5]; // triangle, bar: a quarter (or half) turn is plainly visible

export const countFor = (k: number) => Math.min(11, 5 + Math.floor(k / 3));
const sizeFor = (k: number) => Math.max(8.5, 10.5 - k * 0.1);

function free(items: Item[], x: number, y: number, r: number, skip = -1) {
  if (x < r + 2 || x > 98 - r || y < r + 2 || y > 98 - r) return false;
  return items.every((o) => o.id === skip || Math.hypot(o.x - x, o.y - y) > o.r + r + 3);
}

function place(rng: Rng, items: Item[], r: number): { x: number; y: number } | null {
  for (let t = 0; t < 200; t++) {
    const x = Math.round(rng.range(r + 2, 98 - r));
    const y = Math.round(rng.range(r + 2, 98 - r));
    if (free(items, x, y, r)) return { x, y };
  }
  return null;
}

export function cardAt(seed: string, k: number): Card {
  const rng = createRng(`samesame:${seed}:${k}`);
  const n = countFor(k);
  const base = sizeFor(k);
  const left: Item[] = [];
  for (let i = 0; i < n; i++) {
    const r = Math.round(base * rng.range(0.9, 1.15) * 10) / 10;
    const p = place(rng, left, r);
    if (!p) break;
    left.push({ id: i, shape: rng.int(0, SHAPES.length - 1), color: rng.int(0, COLORS.length - 1), x: p.x, y: p.y, r, rot: rng.pick([0, 0, 90, 180, 270]) });
  }
  const same = rng.next() < 0.5;
  if (same) return { left, right: left.map((x) => ({ ...x })), same, change: null, at: null };

  // Early cards use loud changes; later ones mix in nudges and turns.
  const loud: Change[] = ["color", "missing", "shape", "extra"];
  const quiet: Change[] = ["move", "turn", "color", "shape"];
  const pool = k < 5 ? loud : k < 12 ? [...loud, "move"] : quiet;
  const right = left.map((x) => ({ ...x }));
  for (let tries = 0; tries < 20; tries++) {
    const change = rng.pick(pool);
    const target = rng.int(0, right.length - 1);
    const it = right[target]!;
    if (change === "color") {
      it.color = (it.color + rng.int(1, COLORS.length - 1)) % COLORS.length;
      return { left, right, same, change, at: { x: it.x, y: it.y, r: it.r + 4 } };
    }
    if (change === "shape") {
      const was = it.shape;
      // circle <-> ring is a fair change only when big; skip that swap.
      const options = SHAPES.map((_, j) => j).filter((j) => j !== was && !((was === 0 && j === 4) || (was === 4 && j === 0)));
      it.shape = rng.pick(options);
      return { left, right, same, change, at: { x: it.x, y: it.y, r: it.r + 4 } };
    }
    if (change === "missing") {
      const gone = right.splice(target, 1)[0]!;
      const flip = rng.next() < 0.5;
      return flip ? { left: right, right: left, same, change, at: { x: gone.x, y: gone.y, r: gone.r + 4 } } : { left, right, same, change, at: { x: gone.x, y: gone.y, r: gone.r + 4 } };
    }
    if (change === "extra") {
      const r = base;
      const p = place(rng, right, r);
      if (!p) continue;
      right.push({ id: right.length + 100, shape: rng.int(0, SHAPES.length - 1), color: rng.int(0, COLORS.length - 1), x: p.x, y: p.y, r, rot: 0 });
      return { left, right, same, change, at: { x: p.x, y: p.y, r: r + 4 } };
    }
    if (change === "move") {
      const d = rng.range(11, 16);
      const a = rng.range(0, Math.PI * 2);
      const x = Math.round(it.x + Math.cos(a) * d);
      const y = Math.round(it.y + Math.sin(a) * d);
      if (!free(right, x, y, it.r, it.id)) continue;
      const at = { x: (it.x + x) / 2, y: (it.y + y) / 2, r: it.r + d / 2 + 4 };
      it.x = x;
      it.y = y;
      return { left, right, same, change, at };
    }
    if (change === "turn") {
      if (!TURNABLE.includes(it.shape)) continue;
      it.rot = (it.rot + (it.shape === 2 ? 180 : 90)) % 360;
      return { left, right, same, change, at: { x: it.x, y: it.y, r: it.r + 4 } };
    }
  }
  // Fallback: a colour change always works.
  const it = right[0]!;
  it.color = (it.color + 2) % COLORS.length;
  return { left, right, same, change: "color", at: { x: it.x, y: it.y, r: it.r + 4 } };
}

export function createCards(seed: string): Card[] {
  return Array.from({ length: CARDS }, (_, k) => cardAt(seed, k));
}

export const SPEED = { max: 100, windowMs: 4000, fastestMs: 450, power: 1.4 };

export interface Call {
  right: boolean;
  points: number;
  speed: number;
  mult: number;
  quality: number;
}

export function scoreCall(right: boolean, ms: number, streak: number): Call {
  if (!right) return { right, points: 0, speed: 0, mult: 1, quality: 0 };
  const speed = speedBonus(ms, SPEED);
  const mult = comboMultiplier(streak);
  return { right, points: Math.round((100 + speed) * mult), speed, mult, quality: Math.min(1, 0.5 + speed / 200) };
}

export const CHANGE_TEXT: Record<Change, string> = {
  color: "One shape changed colour",
  shape: "One shape changed",
  missing: "One shape is missing",
  extra: "One shape is extra",
  move: "One shape moved",
  turn: "One shape is turned",
};
