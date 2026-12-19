import { lerp } from "@/games/kit/reaction-kit";
import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Whack: nine holes. Gems pop up: tap them before they sink. Bombs pop up too: leave them.
 * 45 seconds, three lives (one per bomb you hit). Pops come faster, stay shorter and come in
 * pairs as the clock runs down. The whole schedule comes from the seed.
 */

export const DURATION_MS = 45_000;
export const LIVES = 3;
export const HOLES = 9;

export type Kind = "gem" | "gold" | "bomb";

export interface Pop {
  index: number;
  hole: number;
  kind: Kind;
  /** ms after the start when it appears */
  atMs: number;
  /** how long it stays up */
  lifeMs: number;
}

export function createPops(seed: string): Pop[] {
  const rng = createRng(`whack:${seed}`);
  const busy = Array.from({ length: HOLES }, () => 0);
  const out: Pop[] = [];
  let t = 500;
  let lastHole = -1;
  while (t < DURATION_MS - 500) {
    const p = t / DURATION_MS;
    const lifeMs = Math.round(lerp(1400, 720, p) * rng.range(0.9, 1.1));
    // Later on, two pop up at once now and then.
    const count = p > 0.3 && rng.next() < lerp(0.15, 0.45, (p - 0.3) / 0.7) ? 2 : 1;
    const placed: Kind[] = [];
    for (let k = 0; k < count; k++) {
      const free = Array.from({ length: HOLES }, (_, h) => h).filter((h) => busy[h]! <= t && h !== lastHole);
      if (free.length === 0) break;
      const hole = rng.pick(free);
      let kind: Kind = rng.next() < lerp(0.12, 0.32, p) ? "bomb" : p > 0.15 && rng.next() < 0.09 ? "gold" : "gem";
      // A pair is never two bombs (nothing to do) and the very first pops are always gems.
      if (kind === "bomb" && (placed.includes("bomb") || t < 2500)) kind = "gem";
      placed.push(kind);
      busy[hole] = t + lifeMs + 160;
      lastHole = hole;
      out.push({ index: out.length, hole, kind, atMs: Math.round(t), lifeMs: kind === "gold" ? Math.round(lifeMs * 0.8) : lifeMs });
    }
    t += lerp(820, 360, p) * rng.range(0.75, 1.25) * (count === 2 ? 1.3 : 1);
  }
  return out;
}

export const SPEED: SpeedCurve = { max: 60, windowMs: 1100, fastestMs: 260, power: 1.3 };
export const GEM_BASE = 40;
export const GOLD_BASE = 150;

export type Outcome = "hit" | "miss" | "bomb";
export interface Whack extends RoundOutcome {
  kind: Kind;
  outcome: Outcome;
  ms: number | null;
}

/** Score one event. `streak` is the combo before this hit. */
export function scoreWhack(kind: Kind, outcome: Outcome, ms: number | null, streak: number): Whack {
  if (outcome !== "hit" || kind === "bomb") return { kind, outcome, ms, points: 0, quality: 0 };
  const base = kind === "gold" ? GOLD_BASE : GEM_BASE;
  const speed = speedBonus(ms ?? SPEED.windowMs, SPEED);
  return { kind, outcome, ms, points: Math.round((base + speed) * comboMultiplier(streak)), quality: 0.4 + 0.6 * (speed / SPEED.max) };
}
