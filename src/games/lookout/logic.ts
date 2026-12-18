import { comboMultiplier, speedBonus } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";

/*
 * Lookout: a crowd of icons, one target card. Exactly one icon in the crowd matches
 * the card in shape, colour and marking. Find it, then the next, for 45 seconds.
 * Each find adds icons and more of them differ from the target by just one thing.
 *
 * Fair on dim phones: six colours far apart (no blue next to cyan, no red next to orange),
 * shapes with different outlines (no circle next to hexagon), markings that are big and dark.
 * Icons are never smaller than ~40 px on a 390 px phone.
 */

export const GAME_MS = 45_000;
export const PENALTY_MS = 2_000;

export const SHAPES = ["circle", "square", "triangle", "star", "heart", "diamond"] as const;
export const COLORS = ["#ef5350", "#f5c542", "#46c07a", "#4d8ff0", "#c070f0", "#eeeae0"] as const;
export const COLOR_NAMES = ["red", "yellow", "green", "blue", "purple", "white"] as const;
export const MARKS = ["plain", "dot", "stripe", "hollow"] as const;
export type Shape = (typeof SHAPES)[number];
export type Mark = (typeof MARKS)[number];

export interface Icon {
  shape: number;
  color: number;
  mark: number;
}

export interface Spot extends Icon {
  /** centre in % of the field */
  x: number;
  y: number;
  /** a little tilt, in degrees; never changes what the icon is */
  tilt: number;
}

export interface Round {
  target: Icon;
  spots: Spot[];
  /** index in `spots` of the one exact match */
  answer: number;
  cols: number;
  rows: number;
}

export const ROUNDS = 60;

export const crowdFor = (k: number) => Math.min(36, 8 + Math.round(k * 2.2));
/** Share of decoys that differ from the target by a single feature. */
export const nearFor = (k: number) => Math.min(0.9, 0.25 + k * 0.05);

const same = (a: Icon, b: Icon) => a.shape === b.shape && a.color === b.color && a.mark === b.mark;

function nearDecoy(rng: Rng, t: Icon): Icon {
  const f = rng.int(0, 2);
  const shift = (n: number, v: number) => (v + rng.int(1, n - 1)) % n;
  if (f === 0) return { ...t, shape: shift(SHAPES.length, t.shape) };
  if (f === 1) return { ...t, color: shift(COLORS.length, t.color) };
  return { ...t, mark: shift(MARKS.length, t.mark) };
}

function anyDecoy(rng: Rng, t: Icon): Icon {
  for (;;) {
    const d = { shape: rng.int(0, SHAPES.length - 1), color: rng.int(0, COLORS.length - 1), mark: rng.int(0, MARKS.length - 1) };
    if (!same(d, t)) return d;
  }
}

export function roundAt(seed: string, k: number): Round {
  const rng = createRng(`lookout:${seed}:${k}`);
  const n = crowdFor(k);
  const target: Icon = { shape: rng.int(0, SHAPES.length - 1), color: rng.int(0, COLORS.length - 1), mark: rng.int(0, MARKS.length - 1) };
  const near = Math.round((n - 1) * nearFor(k));
  const icons: Icon[] = [target];
  for (let i = 1; i < n; i++) icons.push(i <= near ? nearDecoy(rng, target) : anyDecoy(rng, target));
  // Scatter on a loose grid: a few more cells than icons, each icon jittered in its cell.
  const cols = Math.ceil(Math.sqrt(n * 1.25));
  const rows = cols;
  const cells = rng.shuffle(Array.from({ length: cols * rows }, (_, i) => i)).slice(0, n);
  const order = rng.shuffle(icons.map((_, i) => i));
  const tiltMax = k < 6 ? 0 : Math.min(30, (k - 5) * 4);
  const spots: Spot[] = order.map((iconIdx, j) => {
    const c = cells[j]!;
    const icon = icons[iconIdx]!;
    return {
      ...icon,
      x: Math.round(((c % cols) + 0.5 + rng.range(-0.16, 0.16)) * (1000 / cols)) / 10,
      y: Math.round((Math.floor(c / cols) + 0.5 + rng.range(-0.16, 0.16)) * (1000 / rows)) / 10,
      tilt: Math.round(rng.range(-tiltMax, tiltMax)),
    };
  });
  return { target, spots, answer: order.indexOf(0), cols, rows };
}

export function createRounds(seed: string): Round[] {
  return Array.from({ length: ROUNDS }, (_, k) => roundAt(seed, k));
}

export const SPEED = { max: 120, windowMs: 6000, fastestMs: 700, power: 1.3 };

export interface Find {
  points: number;
  speed: number;
  mult: number;
  quality: number;
}

export function scoreFind(ms: number, streak: number): Find {
  const speed = speedBonus(ms, SPEED);
  const mult = comboMultiplier(streak);
  return { points: Math.round((100 + speed) * mult), speed, mult, quality: Math.min(1, 0.45 + speed / 220) };
}

export const describe = (i: Icon) => `${COLOR_NAMES[i.color]} ${SHAPES[i.shape]}${MARKS[i.mark] === "plain" ? "" : MARKS[i.mark] === "hollow" ? ", hollow" : ` with a ${MARKS[i.mark]}`}`;
