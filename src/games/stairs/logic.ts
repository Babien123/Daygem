import { speedBonus } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { DifficultyId } from "@/platform/types";

/*
 * Stairs: a handful of hidden notes sit on tiles in a jumbled row. Tap to hear them, drag them
 * into order from lowest to highest, then check. Pitches are semitones from A4. Later rounds
 * play each note on a different instrument, so you have to hear pitch and not just tone colour.
 */

export const VOICES = ["soft", "pluck", "bell", "chip"] as const;
export type Voice = (typeof VOICES)[number];

export interface Tile {
  id: number;
  semi: number;
  voice: Voice;
  /** a colour index for the tile, unrelated to pitch */
  hue: number;
}

export interface StairsRound {
  /** tiles in their jumbled starting order */
  tiles: Tile[];
  /** tile ids from lowest to highest */
  answer: number[];
  minGap: number;
  mixed: boolean;
}

const PLAN: Record<DifficultyId, { n: number[]; gap: number[]; mixFrom: number }> = {
  easy: { n: [3, 3, 3, 4, 4, 4, 5], gap: [6, 5, 4, 4, 4, 3, 3], mixFrom: 6 },
  normal: { n: [3, 3, 4, 4, 5, 5, 6], gap: [5, 4, 3, 3, 2, 2, 2], mixFrom: 4 },
  hard: { n: [4, 4, 5, 5, 6, 6, 7], gap: [3, 2, 2, 1, 1, 1, 1], mixFrom: 2 },
};
export const ROUNDS = 7;
const LO = -9; // C4
const HI = 10; // G5

export function createRounds(seed: string, difficulty: DifficultyId = "normal"): StairsRound[] {
  const rng = createRng(`stairs:${seed}:${difficulty}`);
  const plan = PLAN[difficulty];
  return plan.n.map((n, i) => {
    const minGap = plan.gap[i]!;
    // Draw n pitches with every pair at least minGap apart: pick from the slack left over.
    const slack = HI - LO - (n - 1) * minGap;
    const cuts = Array.from({ length: n }, () => rng.int(0, slack)).sort((a, b) => a - b);
    const semis = cuts.map((c, k) => LO + c + k * minGap);
    const mixed = i >= plan.mixFrom;
    const voices = mixed ? rng.shuffle([...VOICES, ...VOICES]) : [];
    const hues = rng.shuffle([0, 1, 2, 3, 4, 5, 6]);
    const sortedTiles: Tile[] = semis.map((semi, k) => ({ id: k, semi, voice: mixed ? voices[k]! : "soft", hue: hues[k]! }));
    let tiles = rng.shuffle(sortedTiles);
    // Never start already in order.
    if (tiles.every((t, k) => t.id === k)) tiles = [...tiles.slice(1), tiles[0]!];
    return { tiles, answer: sortedTiles.map((t) => t.id), minGap, mixed };
  });
}

/** Share of neighbouring pairs that go up, 0..1. */
export function orderAccuracy(order: readonly number[], round: StairsRound): number {
  const semi = (id: number) => round.tiles.find((t) => t.id === id)!.semi;
  let ok = 0;
  for (let k = 0; k + 1 < order.length; k++) if (semi(order[k]!) < semi(order[k + 1]!)) ok++;
  return order.length > 1 ? ok / (order.length - 1) : 1;
}

/** Moves the item at `from` to `to`, returning a new array. */
export function moveItem<T>(xs: readonly T[], from: number, to: number): T[] {
  const out = xs.slice();
  const [x] = out.splice(from, 1);
  out.splice(Math.max(0, Math.min(out.length, to)), 0, x!);
  return out;
}

export interface Answer {
  points: number;
  quality: number;
  accuracy: number;
  perfect: boolean;
  exact: number;
  speed: number;
}

export const SPEED = { max: 25, windowMs: 45_000, fastestMs: 5000, power: 1.2 };

/** Up to 100 for how many neighbours go up, 25 for a perfect order, up to 25 more for a quick one. */
export function scoreRound(accuracy: number, ms: number): Answer {
  const perfect = accuracy >= 1;
  const exact = perfect ? 25 : 0;
  const speed = perfect ? speedBonus(ms, SPEED) : 0;
  return { points: Math.round(100 * accuracy ** 1.5) + exact + speed, quality: accuracy, accuracy, perfect, exact, speed };
}
