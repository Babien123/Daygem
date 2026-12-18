import { comboMultiplier } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Last Orders: a memory game about pairing, not sequences. Guests (a shape in a colour) order
 * one at a time. Then they come back in a new order and you serve each one what they asked for.
 */

export const ITEMS = ["coffee", "tea", "juice", "water", "cake", "cookie", "icecream", "sandwich", "soup"] as const;
export type Item = (typeof ITEMS)[number];
export const ITEM_LABEL: Record<Item, string> = {
  coffee: "Coffee",
  tea: "Tea",
  juice: "Juice",
  water: "Water",
  cake: "Cake",
  cookie: "Cookie",
  icecream: "Ice cream",
  sandwich: "Sandwich",
  soup: "Soup",
};

export const SHAPES = ["circle", "square", "triangle", "hexagon", "diamond", "star"] as const;
export type Shape = (typeof SHAPES)[number];
export const COLOURS = [
  { id: "coral", hex: "#ff7a66" },
  { id: "sky", hex: "#5fb2ff" },
  { id: "lime", hex: "#9ee05a" },
  { id: "gold", hex: "#ffd04f" },
  { id: "violet", hex: "#a98bff" },
  { id: "mint", hex: "#4fe0c0" },
] as const;

export interface Guest {
  id: string;
  shape: Shape;
  colour: string;
  colourName: string;
  wants: Item[];
}

export interface Round {
  index: number;
  guests: Guest[];
  /** The order they come back to the counter. */
  serveOrder: number[];
  /** Items on the counter while serving: everything ordered plus decoys. */
  menu: Item[];
}

/** [guests, items per guest] for each round. */
export const PLAN: readonly (readonly [number, 1 | 2])[] = [
  [3, 1],
  [4, 1],
  [5, 1],
  [6, 1],
  [3, 2],
  [4, 2],
  [5, 2],
  [6, 2],
];
export const LIVES = 3;

export function createRounds(seed: string): Round[] {
  const rng = createRng(`lastorders:${seed}`);
  return PLAN.map(([n, per], index) => {
    const shapes = rng.shuffle(SHAPES).slice(0, n);
    const colours = rng.shuffle(COLOURS).slice(0, n);
    const singles = rng.shuffle(ITEMS);
    const seen = new Set<string>();
    const guests: Guest[] = shapes.map((shape, k) => {
      let wants: Item[];
      if (per === 1) wants = [singles[k]!];
      else {
        do wants = rng.shuffle(ITEMS).slice(0, 2).sort();
        while (seen.has(wants.join("+")));
        seen.add(wants.join("+"));
      }
      return { id: `${colours[k]!.id}-${shape}`, shape, colour: colours[k]!.hex, colourName: colours[k]!.id, wants };
    });
    // Come back in a new order: never the same as they arrived.
    let serveOrder = rng.shuffle(guests.map((_, k) => k));
    if (serveOrder.every((g, k) => g === k)) serveOrder = [...serveOrder.slice(1), serveOrder[0]!];
    const ordered = [...new Set(guests.flatMap((g) => g.wants))];
    const decoys = rng.shuffle(ITEMS.filter((i) => !ordered.includes(i)));
    const size = Math.min(ITEMS.length, Math.max(6, ordered.length + 2));
    const menu = ITEMS.filter((i) => ordered.includes(i) || decoys.slice(0, size - ordered.length).includes(i));
    return { index, guests, serveOrder, menu };
  });
}

export interface Serve extends RoundOutcome {
  right: boolean;
  multiplier: number;
}

export function sameOrder(a: readonly Item[], b: readonly Item[]) {
  return a.length === b.length && a.every((x) => b.includes(x));
}

export function scoreServe(g: Guest, given: readonly Item[], streak: number): Serve {
  const right = sameOrder(g.wants, given);
  if (!right) return { right, multiplier: 1, points: 0, quality: given.some((x) => g.wants.includes(x)) ? 0.3 : 0 };
  const multiplier = comboMultiplier(streak);
  return { right, multiplier, points: Math.round(100 * multiplier), quality: 1 };
}

/** Bonus for serving a whole round without a mistake. */
export const perfectBonus = (guests: number) => guests * 50;
