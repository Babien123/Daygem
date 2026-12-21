import { lerp } from "@/games/kit/reaction-kit";
import { comboMultiplier } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Fuse: four slots, bombs light up in them one after another. Each fuse burns for its own time;
 * the last stretch of it is the green "cut" window. Cut inside it to defuse (later pays more),
 * cut before it for a dud, miss it and the bomb blows (a life). The whole schedule comes from the seed.
 */

export const DURATION_MS = 50_000;
export const LIVES = 3;
export const SLOTS = 4;
/** A slot stays busy this long after a bomb's fuse ends (the blast plays). */
export const COOLDOWN_MS = 420;
/** Two fuses never end closer together than this, so no two bombs need cutting in the same instant. */
export const MIN_END_GAP_MS = 240;

export interface Bomb {
  index: number;
  slot: number;
  /** ms after the start when it is lit */
  atMs: number;
  /** total burn time */
  burnMs: number;
  /** length of the green window at the end of the burn */
  windowMs: number;
  gold: boolean;
}

export const endOf = (b: Bomb) => b.atMs + b.burnMs;

export function createBombs(seed: string): Bomb[] {
  const rng = createRng(`fuse:${seed}`);
  const freeAt = Array.from({ length: SLOTS }, () => 0);
  const out: Bomb[] = [];
  let t = 400;
  let lastSlot = -1;
  while (t < DURATION_MS - 2500) {
    const p = t / DURATION_MS;
    const free = Array.from({ length: SLOTS }, (_, i) => i).filter((i) => freeAt[i]! <= t && i !== lastSlot);
    if (free.length === 0) {
      t = Math.max(t + 50, Math.min(...freeAt.map((f, i) => (i === lastSlot ? Infinity : f))));
      continue;
    }
    const slot = rng.pick(free);
    const gold = t > 6000 && rng.next() < 0.11;
    let burnMs = Math.round(lerp(4600, 3000, p) * rng.range(0.7, 1.3) * (gold ? 0.72 : 1));
    // Keep fuse ends apart from every bomb that is still burning.
    const ends = out.filter((b) => endOf(b) > t).map(endOf);
    for (let k = 0; k < 12 && ends.some((e) => Math.abs(e - (t + burnMs)) < MIN_END_GAP_MS); k++) burnMs += 90;
    const windowMs = Math.round(lerp(760, 420, p) * (gold ? 0.7 : 1));
    out.push({ index: out.length, slot, atMs: Math.round(t), burnMs, windowMs, gold });
    freeAt[slot] = t + burnMs + COOLDOWN_MS;
    lastSlot = slot;
    t += lerp(1350, 620, p) * rng.range(0.75, 1.25);
  }
  return out;
}

export const BASE = 30;
export const LATE_BONUS = 70;
export const GOLD_FACTOR = 3;

export type Outcome = "cut" | "dud" | "blown";
export interface Cut extends RoundOutcome {
  outcome: Outcome;
  gold: boolean;
  /** 0 at the start of the window, 1 at the very end; null when not cut in the window */
  late: number | null;
  base: number;
  mult: number;
}

/** Score a tap `elapsed` ms after the bomb was lit (null: never cut). `streak` is the combo before it. */
export function scoreCut(b: Bomb, elapsed: number | null, streak: number): Cut {
  if (elapsed === null || elapsed >= b.burnMs) return { outcome: "blown", gold: b.gold, late: null, base: 0, mult: 1, points: 0, quality: 0 };
  const open = b.burnMs - b.windowMs;
  if (elapsed < open) return { outcome: "dud", gold: b.gold, late: null, base: 0, mult: 1, points: 0, quality: 0 };
  const late = Math.max(0, Math.min(1, (elapsed - open) / b.windowMs));
  const base = Math.round((BASE + LATE_BONUS * late ** 1.3) * (b.gold ? GOLD_FACTOR : 1));
  const mult = comboMultiplier(streak);
  return { outcome: "cut", gold: b.gold, late, base, mult, points: Math.round(base * mult), quality: 0.35 + 0.65 * late };
}
