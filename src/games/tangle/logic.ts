import { createRng } from "@/platform/rng";

/**
 * Tangle: n threads run top to bottom through a few layers. At every layer each thread sits in its
 * own slot, and between layers it swings to a new slot on a smooth S-curve, so two threads cross at
 * most once between layers and never touch at a layer. Follow the glowing thread to its exit.
 */

export const ROUNDS = 8;
export const VIEW_W = 100;
export const VIEW_H = 112;
/** Top and bottom y of the threads, in view units. */
export const TOP = 12;
export const BOTTOM = 102;

const STRANDS = [3, 4, 4, 5, 5, 6, 6, 7] as const;
const LAYERS = [3, 4, 5, 5, 6, 6, 7, 7] as const;

export interface Knot {
  index: number;
  strands: number;
  /** slots[layer][strand] = slot index at that layer (layer 0 = top: slot = strand). */
  slots: number[][];
  /** The thread to follow (its top slot). */
  start: number;
  /** Bottom slot where it comes out. */
  answer: number;
  /** Drawing order of the threads (later ones pass over earlier ones). */
  order: number[];
  timeMs: number;
}

export const slotX = (slot: number, n: number) => 12 + (76 * slot) / Math.max(1, n - 1);
export const layerY = (layer: number, layers: number) => TOP + ((BOTTOM - TOP) * layer) / layers;

/** Number of pairwise crossings between two layers. */
export function crossings(a: readonly number[], b: readonly number[]): number {
  let c = 0;
  for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if ((a[i]! - a[j]!) * (b[i]! - b[j]!) < 0) c++;
  return c;
}

export function createKnots(seed: string): Knot[] {
  const rng = createRng(`tangle:${seed}`);
  return Array.from({ length: ROUNDS }, (_, index) => {
    const n = STRANDS[index]!;
    const layers = LAYERS[index]!;
    // Early knots: threads move at most 2 slots per layer; later anything goes.
    const maxMove = index < 2 ? 1 : index < 4 ? 2 : n;
    const slots: number[][] = [Array.from({ length: n }, (_, s) => s)];
    for (let l = 1; l <= layers; l++) {
      const prev = slots[l - 1]!;
      let best: number[] | null = null;
      let bestScore = -1;
      for (let attempt = 0; attempt < 40; attempt++) {
        // slotOf: slot -> strand at the new layer
        const perm = rng.shuffle([...Array(n).keys()]);
        const next = prev.map((p) => perm[p]!);
        if (next.some((s, i) => Math.abs(s - prev[i]!) > maxMove)) continue;
        const c = crossings(prev, next);
        if (c === 0) continue;
        // Prefer a healthy but not absurd number of crossings.
        const want = Math.min(n * (n - 1) * 0.5 * 0.6, 1 + index * 0.7);
        const score = 10 - Math.abs(c - want) + rng.next();
        if (score > bestScore) {
          best = next;
          bestScore = score;
        }
      }
      if (!best) {
        // Fallback: swap one adjacent pair.
        const k = rng.int(0, n - 2);
        best = prev.map((s) => (s === k ? k + 1 : s === k + 1 ? k : s));
      }
      slots.push(best);
    }
    const start = rng.int(0, n - 1);
    const answer = slots[layers]![start]!;
    return { index, strands: n, slots, start, answer, order: rng.shuffle([...Array(n).keys()]), timeMs: 6000 + 900 * n + 600 * layers };
  });
}

/** SVG path of one thread: S-curves between layers, vertical at every layer. */
export function strandPath(k: Pick<Knot, "slots" | "strands">, strand: number): string {
  const layers = k.slots.length - 1;
  const f = (v: number) => Math.round(v * 100) / 100;
  let x0 = slotX(k.slots[0]![strand]!, k.strands);
  let y0 = TOP - 6;
  let d = `M${f(x0)} ${f(y0)} L${f(x0)} ${f(TOP)}`;
  y0 = TOP;
  for (let l = 1; l <= layers; l++) {
    const x1 = slotX(k.slots[l]![strand]!, k.strands);
    const y1 = layerY(l, layers);
    const m = (y1 - y0) * 0.5;
    d += ` C${f(x0)} ${f(y0 + m)} ${f(x1)} ${f(y1 - m)} ${f(x1)} ${f(y1)}`;
    x0 = x1;
    y0 = y1;
  }
  return `${d} L${f(x0)} ${f(BOTTOM + 4)}`;
}
