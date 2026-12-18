import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";
import { STATEMENTS, type Tier } from "./data";

/**
 * Fact or Fiction: a 60-second sprint. A statement appears; call it fact or fiction.
 * Right answers build a combo; a wrong one shows why, which costs you time.
 */

export const SPRINT_MS = 60_000;
export const DECK = 80;
/** How long a wrong answer's explanation stays up (the clock keeps running). */
export const WRONG_MS = 1600;
const SPEED: SpeedCurve = { max: 50, windowMs: 4000, fastestMs: 500, power: 1.4 };

export interface Card {
  index: number;
  text: string;
  truth: boolean;
  why: string;
  tier: Tier;
}

/** Tier for the n-th card: easy start, then mostly medium, then the surprises. */
const tierAt = (n: number): Tier => (n < 6 ? 1 : n < 18 ? 2 : n % 3 === 0 ? 2 : 3);

export function createDeck(seed: string): Card[] {
  const rng = createRng(`factorfiction:${seed}`);
  const pools = new Map<string, number[]>();
  const key = (tier: Tier, truth: boolean) => `${tier}${truth ? "t" : "f"}`;
  for (const tier of [1, 2, 3] as const)
    for (const truth of [true, false]) {
      const ids = STATEMENTS.map((s, i) => [s, i] as const)
        .filter(([s]) => s[3] === tier && s[1] === truth)
        .map(([, i]) => i);
      pools.set(key(tier, truth), rng.shuffle(ids));
    }
  const used = new Set<number>();
  const out: Card[] = [];
  let run = 0;
  let last: boolean | null = null;
  for (let n = 0; out.length < DECK && n < DECK * 4; n++) {
    // Half facts, half fiction, never more than three of the same in a row.
    let truth = rng.next() < 0.5;
    if (run >= 3 && truth === last) truth = !truth;
    let tier = tierAt(out.length);
    let pool: number[] = pools.get(key(tier, truth))!;
    // Fall back to a neighbouring tier when one runs dry (only on very long runs).
    for (const t of [tier, 2, 3, 1] as Tier[]) {
      pool = pools.get(key(t, truth))!;
      if (pool.some((i) => !used.has(i))) {
        tier = t;
        break;
      }
    }
    const id: number | undefined = pool.find((i) => !used.has(i));
    if (id === undefined) continue;
    used.add(id);
    const [text, t, why] = STATEMENTS[id]!;
    out.push({ index: out.length, text, truth: t, why, tier });
    run = t === last ? run + 1 : 1;
    last = t;
  }
  return out;
}

export interface Answer extends RoundOutcome {
  said: boolean;
  right: boolean;
  speed: number;
  multiplier: number;
}

export function scoreCard(c: Card, said: boolean, ms: number, streak: number): Answer {
  const right = said === c.truth;
  if (!right) return { said, right, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const speed = speedBonus(ms, SPEED);
  const multiplier = comboMultiplier(streak);
  return { said, right, speed, multiplier, points: Math.round((100 + speed) * multiplier), quality: 0.6 + (0.4 * speed) / SPEED.max };
}

/** At most `max` rounds for the results. A human rarely answers more than ~40 in a minute; past `max` (a
 * very fast run) neighbouring answers are merged, which keeps the share pattern readable. */
export function compactRounds(all: readonly RoundOutcome[], max = 48): RoundOutcome[] {
  if (all.length <= max) return all.map(({ quality, points }) => ({ quality, points }));
  const size = Math.ceil(all.length / max);
  const out: RoundOutcome[] = [];
  for (let i = 0; i < all.length; i += size) {
    const g = all.slice(i, i + size);
    out.push({ quality: g.reduce((t, r) => t + r.quality, 0) / g.length, points: g.reduce((t, r) => t + r.points, 0) });
  }
  return out;
}
