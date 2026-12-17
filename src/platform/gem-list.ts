import { createRng } from "./rng";

/** The gems, cheapest first. Only depends on rng, so leagues and achievements can use it without import cycles. */

export type GemId = "quartz" | "topaz" | "amethyst" | "emerald" | "sapphire" | "ruby" | "diamond";

export interface Gem {
  id: GemId;
  name: string;
  /** Light and dark face colours for the drawn gem. */
  light: string;
  dark: string;
  /** Glow / accent colour. */
  glow: string;
  /** Relative chance of being the gem of the day. */
  weight: number;
  rarity: "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary";
}

/** Cheapest first. Also the league ladder, so the order matters. */
export const GEMS: readonly Gem[] = [
  { id: "quartz", name: "Quartz", light: "#f1eee8", dark: "#9c968c", glow: "#e7e2d8", weight: 24, rarity: "Common" },
  { id: "topaz", name: "Topaz", light: "#ffd59a", dark: "#c9771f", glow: "#ffb54d", weight: 20, rarity: "Common" },
  { id: "amethyst", name: "Amethyst", light: "#d6b8ff", dark: "#6b3fc0", glow: "#a77bff", weight: 18, rarity: "Uncommon" },
  { id: "emerald", name: "Emerald", light: "#9ff0c4", dark: "#13865a", glow: "#3ddc97", weight: 14, rarity: "Uncommon" },
  { id: "sapphire", name: "Sapphire", light: "#a9c8ff", dark: "#2148b8", glow: "#5b8cff", weight: 12, rarity: "Rare" },
  { id: "ruby", name: "Ruby", light: "#ffa3b5", dark: "#b0123c", glow: "#ff4d73", weight: 8, rarity: "Epic" },
  { id: "diamond", name: "Diamond", light: "#ffffff", dark: "#8fd8ff", glow: "#c9f0ff", weight: 4, rarity: "Legendary" },
];

export const gemById = (id: GemId): Gem => GEMS.find((g) => g.id === id)!;



const pickWeighted = (pool: readonly Gem[], r: number): Gem => {
  let x = r * pool.reduce((t, g) => t + g.weight, 0);
  for (const g of pool) if ((x -= g.weight) < 0) return g;
  return pool[pool.length - 1]!;
};
const chain: Gem[] = [];

/**
 * The gem of a daily puzzle: a weighted pick, the same for everyone, never the gem of the day before.
 * Each day depends on the previous one, so the chain is built once from puzzle 1 and cached.
 */
export function gemOfDay(puzzle: number): Gem {
  const p = Math.max(1, Math.floor(puzzle));
  for (let i = chain.length + 1; i <= p; i++) {
    const prev = chain[i - 2];
    chain.push(pickWeighted(prev ? GEMS.filter((g) => g.id !== prev.id) : GEMS, createRng(`gem:${i}`).next()));
  }
  return chain[p - 1]!;
}
