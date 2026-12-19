import { comboMultiplier, speedBonus } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Retrace: a path of dots on a grid draws itself, then disappears; you redraw it.
 * Paths move between neighbouring dots (diagonals too) and never visit a dot twice,
 * like a phone pattern lock, so dragging through them is unambiguous.
 */

export const LIVES = 3;
/** Path lengths (dots) for each level. A failed level is replaced by a new path of the same length. */
export const LENGTHS = [4, 5, 6, 7, 7, 8, 9, 10, 11, 12, 13, 14] as const;
/** Tries per level: one path for the first go plus one per life. */
export const TRIES = LIVES;

export interface Level {
  index: number;
  size: number;
  /** Dot indices (row * size + col), in order. */
  path: number[];
  /** Drawing speed while watching, per segment. */
  stepMs: number;
  /** How long the full path stays visible before it fades. */
  holdMs: number;
}

export const sizeFor = (len: number) => (len <= 6 ? 4 : 5);

const DIRS = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1], [0, 1],
  [1, -1], [1, 0], [1, 1],
] as const;

/** Do segments a→b and c→d form an X (the two diagonals of one square)? */
export function crosses(size: number, a: number, b: number, c: number, d: number) {
  const [ar, ac, br, bc] = [Math.floor(a / size), a % size, Math.floor(b / size), b % size];
  const [cr, cc, dr, dc] = [Math.floor(c / size), c % size, Math.floor(d / size), d % size];
  if (Math.abs(ar - br) !== 1 || Math.abs(ac - bc) !== 1 || Math.abs(cr - dr) !== 1 || Math.abs(cc - dc) !== 1) return false;
  const sq1 = [Math.min(ar, br), Math.min(ac, bc)];
  const sq2 = [Math.min(cr, dr), Math.min(cc, dc)];
  if (sq1[0] !== sq2[0] || sq1[1] !== sq2[1]) return false;
  return (ar - br) * (ac - bc) !== (cr - dr) * (cc - dc);
}

export function countCrossings(size: number, path: readonly number[]) {
  let n = 0;
  for (let i = 0; i + 1 < path.length; i++) for (let j = i + 2; j + 1 < path.length; j++) if (crosses(size, path[i]!, path[i + 1]!, path[j]!, path[j + 1]!)) n++;
  return n;
}

function walk(rng: Rng, size: number, len: number): number[] | null {
  const path = [rng.int(0, size * size - 1)];
  const used = new Set(path);
  let straight = 0;
  let lastDir = -1;
  while (path.length < len) {
    const cur = path[path.length - 1]!;
    const r = Math.floor(cur / size);
    const c = cur % size;
    const options = rng.shuffle(DIRS.map((d, k) => k)).filter((k) => {
      const nr = r + DIRS[k]![0];
      const nc = c + DIRS[k]![1];
      if (nr < 0 || nc < 0 || nr >= size || nc >= size || used.has(nr * size + nc)) return false;
      // Long straight runs make dull shapes.
      return !(k === lastDir && straight >= 1);
    });
    if (!options.length) return null;
    const k = options[0]!;
    straight = k === lastDir ? straight + 1 : 0;
    lastDir = k;
    const next = (r + DIRS[k]![0]) * size + c + DIRS[k]![1];
    path.push(next);
    used.add(next);
  }
  return path;
}

/** A serpentine fallback that always fits. */
function snake(size: number, len: number): number[] {
  const out: number[] = [];
  for (let r = 0; r < size && out.length < len; r++)
    for (let k = 0; k < size && out.length < len; k++) out.push(r * size + (r % 2 ? size - 1 - k : k));
  return out;
}

export function makePath(rng: Rng, size: number, len: number, wantCross: boolean): number[] {
  for (let attempt = 0; attempt < 300; attempt++) {
    const p = walk(rng, size, len);
    if (!p) continue;
    const x = countCrossings(size, p);
    if (wantCross ? x >= 1 : x === 0) return p;
  }
  return snake(size, len);
}

/** levels[i][t] is try t of level i. */
export function createLevels(seed: string): Level[][] {
  const rng = createRng(`retrace:${seed}`);
  return LENGTHS.map((len, index) => {
    const size = sizeFor(len);
    const stepMs = Math.max(230, 420 - index * 18);
    const holdMs = 700 + len * 40;
    return Array.from({ length: TRIES }, () => ({ index, size, path: makePath(rng, size, len, index >= 4), stepMs, holdMs }));
  });
}

export interface Attempt extends RoundOutcome {
  len: number;
  clean: boolean;
  base: number;
  speed: number;
  multiplier: number;
}

export const basePoints = (len: number) => 100 + 20 * (len - 4);

export function scoreAttempt(len: number, drawMs: number, streak: number): Attempt {
  const base = basePoints(len);
  const speed = speedBonus(drawMs, { max: 40 + 6 * len, windowMs: 900 * len, fastestMs: 160 * len, power: 1.5 });
  const multiplier = comboMultiplier(streak);
  return { len, clean: true, base, speed, multiplier, points: Math.round((base + speed) * multiplier), quality: 1 };
}

export function failedAttempt(len: number, reached: number): Attempt {
  return { len, clean: false, base: 0, speed: 0, multiplier: 1, points: 0, quality: Math.min(0.5, reached / len / 2) };
}
