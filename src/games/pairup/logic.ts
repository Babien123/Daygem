import { comboMultiplier, speedBonus } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";

/*
 * Pair Up: a wall of little quilt tiles. Exactly two are identical. Find them.
 * The other tiles are near-copies: one, two or three squares differ, and later a
 * turned copy of the pair sneaks in (turned doesn't count). Ten walls.
 *
 * Decoys grow from each other, not only from the pair, so a cell-by-cell "majority vote"
 * doesn't give the pair away. Colours are strong and far apart on a dark ground.
 */

export const ROUNDS = 10;
/** Seconds per wall grow with the wall. */
export const roundMs = (tiles: number) => (tiles <= 9 ? 15_000 : tiles <= 12 ? 20_000 : 25_000);
export const MISS_COST = 40;

export interface Level {
  tiles: number;
  k: number;
  colors: number;
  /** squares changed per decoy step */
  m: number;
  turned: boolean;
}

export const LEVELS: Level[] = [
  { tiles: 6, k: 3, colors: 2, m: 2, turned: false },
  { tiles: 8, k: 3, colors: 2, m: 2, turned: false },
  { tiles: 9, k: 3, colors: 2, m: 1, turned: false },
  { tiles: 12, k: 3, colors: 3, m: 2, turned: false },
  { tiles: 12, k: 4, colors: 2, m: 2, turned: true },
  { tiles: 12, k: 4, colors: 3, m: 1, turned: true },
  { tiles: 16, k: 4, colors: 2, m: 1, turned: true },
  { tiles: 16, k: 4, colors: 3, m: 1, turned: true },
  { tiles: 16, k: 4, colors: 3, m: 1, turned: true },
  { tiles: 20, k: 4, colors: 3, m: 1, turned: true },
];

/** Palettes: index 0 is the empty square. */
export const PALETTES = [
  ["#22242e", "#f5c542", "#4d8ff0", "#ef5350"],
  ["#22242e", "#46c07a", "#c070f0", "#f5c542"],
  ["#22242e", "#ef5350", "#eeeae0", "#4d8ff0"],
  ["#22242e", "#4d8ff0", "#f5a142", "#eeeae0"],
] as const;

export interface Round {
  k: number;
  palette: number;
  /** each tile's squares, row by row, as palette indices */
  tiles: number[][];
  /** the two identical tiles */
  pair: [number, number];
}

const key = (p: number[]) => p.join("");

export function rotate(p: number[], k: number): number[] {
  return p.map((_, i) => {
    const r = Math.floor(i / k);
    const c = i % k;
    // new[r][c] = old[k-1-c][r]
    return p[(k - 1 - c) * k + r]!;
  });
}

function mutate(rng: Rng, p: number[], m: number, colors: number): number[] {
  const out = p.slice();
  const cells = rng.shuffle(out.map((_, i) => i)).slice(0, m);
  for (const c of cells) out[c] = (out[c]! + rng.int(1, colors)) % (colors + 1);
  return out;
}

export function roundAt(seed: string, index: number): Round {
  const rng = createRng(`pairup:${seed}:${index}`);
  const lv = LEVELS[Math.min(index, LEVELS.length - 1)]!;
  const n = lv.k * lv.k;
  let pair: number[] = [];
  // A pair pattern with some body: at least a third of squares filled, and not the same when turned.
  for (let tries = 0; tries < 200; tries++) {
    pair = Array.from({ length: n }, () => (rng.next() < 0.38 ? 0 : rng.int(1, lv.colors)));
    const filled = pair.filter((x) => x > 0).length;
    if (filled >= n / 3 && filled <= n - 2 && key(rotate(pair, lv.k)) !== key(pair)) break;
  }
  const family: number[][] = [pair];
  const seen = new Set([key(pair)]);
  if (lv.turned) {
    const t = rng.next() < 0.5 ? rotate(pair, lv.k) : rotate(rotate(rotate(pair, lv.k), lv.k), lv.k);
    if (!seen.has(key(t))) {
      family.push(t);
      seen.add(key(t));
    }
  }
  let guard = 0;
  while (family.length < lv.tiles - 1 && guard++ < 2000) {
    // Mostly mutate the pair itself; sometimes grow from an existing decoy.
    const from = rng.next() < 0.6 ? pair : family[rng.int(0, family.length - 1)]!;
    const d = mutate(rng, from, lv.m, lv.colors);
    if (seen.has(key(d))) continue;
    seen.add(key(d));
    family.push(d);
  }
  const tiles = rng.shuffle([...family, pair.slice()]);
  const first = tiles.findIndex((t) => key(t) === key(pair));
  const second = tiles.findIndex((t, i) => i !== first && key(t) === key(pair));
  return { k: lv.k, palette: rng.int(0, PALETTES.length - 1), tiles, pair: [first, second] };
}

export function createRounds(seed: string): Round[] {
  return Array.from({ length: ROUNDS }, (_, i) => roundAt(seed, i));
}

export const SPEED = { max: 150, windowMs: 18_000, fastestMs: 1500, power: 1.3 };

export interface Answer {
  right: boolean;
  points: number;
  base: number;
  speed: number;
  mult: number;
  misses: number;
  quality: number;
}

export function scoreAnswer(right: boolean, ms: number, misses: number, streak: number): Answer {
  if (!right) return { right, points: 0, base: 0, speed: 0, mult: 1, misses, quality: 0 };
  const base = Math.max(20, 100 - MISS_COST * misses);
  const speed = speedBonus(ms, SPEED);
  const mult = misses ? 1 : comboMultiplier(streak);
  return { right, points: Math.round((base + speed) * mult), base, speed, mult, misses, quality: misses ? 0.35 : Math.min(1, 0.5 + speed / 300) };
}
