import type { HueId } from "@/components/play/palette";
import { AI_STORE, YOUR_STORE } from "./logic";

/*
 * Where everything lies on the board, in units of a hundredth of its width.
 * The two stores lie between the rows instead of beyond their ends: the seeds still go round in a ring
 * (your row, your store, the computer's row, its store), and the pits get room for a finger on a phone.
 */
export const RATIO = 1.42;
const HEIGHT = 100 / RATIO;
const COLUMN = 15.6;
const ROW = 17;

export const isStore = (pit: number) => pit === YOUR_STORE || pit === AI_STORE;

/** The middle of a pit or a store. */
export function middle(pit: number): readonly [number, number] {
  if (pit === YOUR_STORE) return [74.1, HEIGHT / 2];
  if (pit === AI_STORE) return [25.9, HEIGHT / 2];
  const column = pit < 6 ? pit : 12 - pit;
  return [50 + (column - 2.5) * COLUMN, pit < 6 ? HEIGHT - ROW : ROW];
}

export const MARBLES: readonly HueId[] = ["gold", "green", "ice", "pink", "violet", "teal"];

/** A pit fills from the middle out, then in layers on top of each other. [radius, angle, lift] */
const HEAP: ReadonlyArray<readonly [number, number, number]> = [
  [0, 0, 0],
  ...[0, 60, 180, 240, 120, 300].map((a) => [4.35, a, 0] as const),
  ...[30, 150, 270, 90, 210, 330].map((a) => [2.6, a, 1.3] as const),
  ...[0, 120, 240, 60, 180, 300].map((a) => [3.6, a, 2.4] as const),
  [0, 0, 3.4],
];

/** Place number `k` in a pit or a store: x and y from its middle, and the layer it lies in. */
export function seat(pit: number, k: number): { x: number; y: number; layer: number } {
  // A nudge of its own for every place, so the heaps don't look stamped.
  const nudge = (n: number) => ((((pit * 31 + k * 17 + n * 7) * 13) % 11) / 11 - 0.5) * 0.7;
  if (isStore(pit)) {
    // The two stores fill from where they meet towards the sides. The far end stays free for the number.
    const side = pit === YOUR_STORE ? 1 : -1;
    const [layer, n, rows] = k < 21 ? [0, k, [0, -4.6, 4.6]] : k < 33 ? [1, k - 21, [-2.4, 2.4]] : [2, Math.min(k - 33, 14), [0, -4.4, 4.4]];
    const column = Math.floor(n / rows.length);
    const row = rows[n % rows.length]!;
    const from = [row ? -17.8 : -19.9, -17, -15.4][layer]!;
    return { x: side * (from + column * 4.3) + nudge(1), y: row - layer * 1.3 + nudge(2) * 0.6, layer };
  }
  const [r, a, lift] = HEAP[Math.min(k, HEAP.length - 1)]!;
  const angle = ((a + pit * 47) * Math.PI) / 180;
  return { x: Math.cos(angle) * r + nudge(1), y: Math.sin(angle) * r - lift + nudge(2), layer: Math.round(lift) };
}
