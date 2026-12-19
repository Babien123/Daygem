import { comboMultiplier, speedBonus } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";

/*
 * Spot: two little landscapes, side by side. They look the same, but a few things
 * differ: a colour, something missing, something bigger or smaller. Tap a
 * difference in either picture. Five scenes, each busier, with more to find.
 *
 * Fairness on small, dim phone screens:
 *   - colour changes jump at least three steps around an eight-colour wheel (red never
 *     becomes orange), or between lit and dark windows;
 *   - size changes are x1.5 or x0.62; nothing smaller than a flower can change;
 *   - two differences never sit on top of each other, and every tap target is at
 *     least 12 scene units (~22 px on a 390 px phone) around the change.
 */

export const W = 200;
export const H = 130;
export const GROUND = 86;
export const SCENES = 5;
export const SCENE_MS = 32_000;
export const PENALTY_MS = 3_000;
export const DIFFS = [3, 3, 4, 4, 5] as const;

/** Hue wheel: neighbours look alike, three steps apart never do. */
export const WHEEL = ["#e5484d", "#f08a3c", "#f5cf4a", "#46b06c", "#2fb6b0", "#4d86e8", "#9a6cf0", "#ec6fb0"] as const;
export const WHITE = "#f3f1ea";
export const LIT = "#f7d66a";
export const DARK = "#243049";
export const LEAF = ["#2b7a43", "#327f3c"] as const;

export type Kind = "sun" | "cloud" | "bird" | "balloon" | "kite" | "house" | "roof" | "chimney" | "door" | "window" | "trunk" | "crown" | "pine" | "fruit" | "car" | "flower" | "mailbox" | "pond";
export type Op = "color" | "remove" | "size";

export interface Part {
  id: number;
  kind: Kind;
  x: number;
  y: number;
  s: number;
  color: string;
  /** hit circle, relative to (x, y) at scale s */
  hx: number;
  hy: number;
  hr: number;
  ops: Op[];
}

export interface Diff {
  part: number;
  op: Op;
  /** which picture carries the change */
  side: 0 | 1;
  /** scale factor, for a size change */
  factor: number;
  /** hit circle in scene units */
  x: number;
  y: number;
  r: number;
}

export interface Scene {
  sky: [string, string];
  ground: string;
  hills: string;
  parts: Part[];
  diffs: Diff[];
  /** parts as drawn on the left and right */
  left: (Part | null)[];
  right: (Part | null)[];
}

const HIT: Record<Kind, [number, number, number]> = {
  sun: [0, 0, 14],
  cloud: [0, -1, 16],
  bird: [0, -1, 8],
  balloon: [0, 2, 10],
  kite: [0, 2, 10],
  house: [0, -13, 15],
  roof: [0, -33, 11],
  chimney: [13, -40, 6],
  door: [0, -7, 7],
  window: [0, 0, 6],
  trunk: [0, -7, 5],
  crown: [0, -25, 13],
  pine: [0, -22, 13],
  fruit: [1, -26, 8],
  car: [0, -7, 14],
  flower: [0, -10, 7],
  mailbox: [0, -14, 7],
  pond: [0, 0, 15],
};

const OPS: Record<Kind, Op[]> = {
  sun: ["color", "size", "remove"],
  cloud: ["size", "remove"],
  bird: ["remove"],
  balloon: ["color", "size", "remove"],
  kite: ["color", "remove"],
  house: ["color"],
  roof: ["color"],
  chimney: ["remove"],
  door: ["color", "remove"],
  window: ["color"],
  trunk: [],
  crown: ["color", "size"],
  pine: ["size", "remove"],
  fruit: ["remove", "color"],
  car: ["color", "remove", "size"],
  flower: ["color", "remove", "size"],
  mailbox: ["color", "remove"],
  pond: ["size", "remove"],
};

/** A clearly different colour for a part. */
export function recolor(rng: Rng, kind: Kind, color: string): string {
  if (kind === "window") return color === LIT ? DARK : LIT;
  if (kind === "crown") return LEAF.includes(color as (typeof LEAF)[number]) ? rng.pick([WHEEL[0], WHEEL[1], WHEEL[2]]) : LEAF[0];
  if (kind === "sun") return color === WHITE ? WHEEL[2] : WHITE;
  if (kind === "fruit") return rng.pick([WHEEL[2], WHEEL[5]]);
  if (color === WHITE) return rng.pick(WHEEL.filter((_, j) => j !== 2));
  const i = WHEEL.indexOf(color as (typeof WHEEL)[number]);
  if (i < 0) return rng.pick(WHEEL);
  const far = WHEEL.filter((_, j) => {
    const d = Math.abs(i - j);
    return Math.min(d, 8 - d) >= 3;
  });
  return rng.pick(far);
}

function colorFor(rng: Rng, kind: Kind): string {
  switch (kind) {
    case "sun":
      return rng.pick([WHEEL[2], WHEEL[1]]);
    case "cloud":
      return WHITE;
    case "bird":
      return "#1d2233";
    case "window":
      return rng.next() < 0.5 ? LIT : DARK;
    case "crown":
    case "pine":
      return rng.pick(LEAF);
    case "trunk":
    case "chimney":
      return "#7a4e33";
    case "fruit":
      return WHEEL[0];
    case "pond":
      return "#4d86e8";
    case "house":
      return rng.pick([WHITE, WHEEL[2], WHEEL[4], WHEEL[7], WHEEL[5]]);
    default:
      return rng.pick(WHEEL);
  }
}

/** Builds one scene. `level` 0..SCENES-1 makes it busier. */
export function sceneAt(seed: string, level: number): Scene {
  const rng = createRng(`spot:${seed}:${level}`);
  const parts: Part[] = [];
  const add = (kind: Kind, x: number, y: number, s = 1, color = colorFor(rng, kind)) => {
    const [hx, hy, hr] = HIT[kind];
    parts.push({ id: parts.length, kind, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, s, color, hx, hy, hr, ops: OPS[kind] });
  };
  const dusk = rng.next() < 0.4;
  const sky: [string, string] = dusk ? ["#2c2a63", "#d9866c"] : ["#3567b0", "#93c0ea"];
  const ground = dusk ? "#4d7a4c" : "#6db35a";
  const hills = dusk ? "#3c6342" : "#57a04f";

  // Sky: sun, clouds, birds, maybe a balloon or a kite.
  const sunLeft = rng.next() < 0.5;
  add("sun", sunLeft ? rng.range(22, 30) : rng.range(170, 178), rng.range(20, 26), 1);
  const skyXs = rng.shuffle([48, 78, 108, 138, sunLeft ? 165 : 30]).slice(0, 2 + Math.min(2, level));
  skyXs.forEach((x, k) => {
    const jx = x + rng.range(-6, 6);
    if (k < 2) add("cloud", jx, rng.range(18, 34), rng.range(0.85, 1.1));
    else if (k === 2) add(rng.next() < 0.5 ? "balloon" : "kite", jx, rng.range(26, 40), 1.1);
    else add("bird", jx, rng.range(16, 30), 1.4);
  });
  if (level >= 2) add("bird", rng.range(60, 140), rng.range(46, 54), 1.3);

  // Ground row: houses, trees, a car, a mailbox, spread across the width.
  type G = "house" | "tree" | "pine" | "car" | "mailbox";
  const WIDTH_OF: Record<G, number> = { house: 52, tree: 30, pine: 28, car: 32, mailbox: 14 };
  const row: G[] = ["house", "tree"];
  if (level >= 1) row.push(rng.next() < 0.5 ? "pine" : "tree");
  if (level >= 2) row.push("car");
  if (level >= 4) row.push("tree");
  // A second house only if the row still fits inside the picture (it overflowed the edge before).
  if (level >= 3) row.push(rng.next() < 0.5 && row.reduce((t, g) => t + WIDTH_OF[g], 0) + WIDTH_OF.house <= W - 8 ? "house" : "mailbox");
  const WIDTH = WIDTH_OF;
  const order = rng.shuffle(row);
  const used = order.reduce((t, g) => t + WIDTH[g], 0);
  const spare = Math.max(0, W - 8 - used);
  const gaps = order.map(() => rng.range(0.4, 1));
  const gsum = gaps.reduce((a, b) => a + b, 0) + 0.6;
  let x = 4 + (spare * 0.3) / gsum;
  order.forEach((g, k) => {
    const cx = x + WIDTH[g] / 2;
    const gy = GROUND + 2;
    if (g === "house") {
      add("chimney", cx, gy, 1);
      add("house", cx, gy, 1);
      add("roof", cx, gy, 1, rng.pick(WHEEL));
      add("door", cx, gy, 1, recolor(rng, "door", parts[parts.length - 2]!.color));
      add("window", cx - 11, gy - 16, 1);
      add("window", cx + 11, gy - 16, 1);
    } else if (g === "tree") {
      add("trunk", cx, gy, 1);
      add("crown", cx, gy, 1);
      if (rng.next() < 0.6) add("fruit", cx, gy, 1);
    } else if (g === "pine") add("pine", cx, gy, 1);
    else if (g === "car") add("car", cx, gy + 4, 1);
    else add("mailbox", cx, gy, 1);
    x += WIDTH[g] + (spare * gaps[k]!) / gsum;
  });

  // Foreground: flowers and maybe a pond.
  const fore = 2 + Math.min(3, level);
  const slots = rng.shuffle([18, 46, 74, 102, 130, 158, 184]);
  let pond = level >= 1 && rng.next() < 0.7;
  for (let k = 0; k < fore + (pond ? 1 : 0); k++) {
    const sx = slots[k]! + rng.range(-4, 4);
    if (pond && sx > 30 && sx < 170) {
      add("pond", sx, rng.range(112, 118), 1);
      pond = false;
    } else add("flower", sx, rng.range(116, 124), 1.15);
  }

  const diffs = pickDiffs(rng, parts, DIFFS[Math.min(level, DIFFS.length - 1)]!);
  const left: (Part | null)[] = parts.map((p) => ({ ...p }));
  const right: (Part | null)[] = parts.map((p) => ({ ...p }));
  for (const d of diffs) {
    const side = d.side === 0 ? left : right;
    const p = side[d.part]!;
    if (d.op === "remove") side[d.part] = null;
    else if (d.op === "color") p.color = recolor(rng, p.kind, p.color);
    else p.s = Math.round(p.s * d.factor * 100) / 100;
  }
  return { sky, ground, hills, parts, diffs, left, right };
}

function pickDiffs(rng: Rng, parts: Part[], n: number): Diff[] {
  const out: Diff[] = [];
  // Spread the kinds of change: cycle through ops so a scene isn't all recolours.
  const opOrder = rng.shuffle<Op>(["color", "remove", "size", "color", "remove"]);
  const pool = rng.shuffle(parts.filter((p) => p.ops.length > 0));
  for (let k = 0; out.length < n && k < 3; k++) {
    for (const p of pool) {
      if (out.length >= n) break;
      if (out.some((d) => d.part === p.id)) continue;
      const want = opOrder[out.length % opOrder.length]!;
      const op = k === 0 ? (p.ops.includes(want) ? want : null) : rng.pick(p.ops);
      if (!op) continue;
      const factor = op !== "size" ? 1 : p.kind === "pond" || rng.next() < 0.55 ? 1.5 : 0.62;
      // A circle that covers the part before and after the change.
      const x1 = p.x + p.hx * p.s;
      const y1 = p.y + p.hy * p.s;
      const x2 = p.x + p.hx * p.s * factor;
      const y2 = p.y + p.hy * p.s * factor;
      const x = (x1 + x2) / 2;
      const y = (y1 + y2) / 2;
      const r = Math.max(p.hr * p.s, p.hr * p.s * factor) + Math.hypot(x2 - x1, y2 - y1) / 2;
      if (out.some((d) => Math.hypot(d.x - x, d.y - y) < d.r + r + 2)) continue;
      // Never hide a difference past the picture's edge.
      if (x < 6 || x > W - 6 || y < 6 || y > H - 6) continue;
      out.push({ part: p.id, op, side: rng.next() < 0.5 ? 0 : 1, factor, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, r: Math.max(12, Math.round(r + 2)) });
    }
  }
  return out;
}

export function createScenes(seed: string): Scene[] {
  return Array.from({ length: SCENES }, (_, i) => sceneAt(seed, i));
}

/** The unfound difference a tap at (x, y) hits, if any. */
export function hitDiff(scene: Scene, found: readonly number[], x: number, y: number): number | null {
  let best: number | null = null;
  let bestD = Infinity;
  scene.diffs.forEach((d, i) => {
    if (found.includes(i)) return;
    const dist = Math.hypot(d.x - x, d.y - y);
    if (dist <= d.r + 3 && dist < bestD) {
      best = i;
      bestD = dist;
    }
  });
  return best;
}

export const CLEAR = { max: 200, windowMs: SCENE_MS, fastestMs: 5000, power: 1.2 };

/** Points for one find: 100, times the combo (unbroken finds, across scenes). */
export function findPoints(streak: number): { points: number; mult: number } {
  const mult = comboMultiplier(streak);
  return { points: Math.round(100 * mult), mult };
}

/** Bonus for clearing a scene, by how long it took. */
export function clearBonus(ms: number): number {
  return speedBonus(ms, CLEAR);
}

export interface SceneResult {
  found: number;
  total: number;
  points: number;
  bonus: number;
  quality: number;
}

export function sceneQuality(found: number, total: number, bonus: number): number {
  return Math.round((0.75 * (found / total) + 0.25 * (bonus / CLEAR.max)) * 100) / 100;
}
