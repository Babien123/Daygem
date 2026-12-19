import { comboMultiplier, speedBonus } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";

/*
 * Odd Beat: a one-bar drum loop goes round and round. At some point one hit changes (it appears,
 * vanishes or moves) and the new version keeps looping. Hit the pad the moment you hear it.
 *
 * A bar is 16 steps (sixteenth notes) on three drums: kick, snare, hat.
 *   level 0: plain beats; a hit appears or disappears on an eighth note
 *   level 1: a kick moves by an eighth, or one is added
 *   level 2: busier loops; a hit moves by a sixteenth, or a hat drops out
 *   level 3: quicker and busier; a sixteenth nudge or a ghost kick
 * "When it changed" is the first step that differs, so reaction time is measured from the
 * first moment the difference could be heard.
 */

export const ROUNDS = 10;
export const LIVES = 3;
export const STEPS = 16;
/** Bars the new version plays before the round counts as missed. */
export const CATCH_BARS = 2;
/** Taps this soon after the change can't be a reaction (they're guesses) and count as early. */
export const MIN_REACTION_MS = 90;
export const SPEED = { max: 150, windowMs: 2400, fastestMs: 250, power: 1.4 };

export type Drum = "kick" | "snare" | "hat";
export const DRUMS: readonly Drum[] = ["kick", "snare", "hat"];
export type Pattern = Record<Drum, number[]>;

export interface Mutation {
  drum: Drum;
  kind: "add" | "remove" | "move";
  from: number | null;
  to: number | null;
}

export interface OddRound {
  level: 0 | 1 | 2 | 3;
  bpm: number;
  before: Pattern;
  after: Pattern;
  mutation: Mutation;
  /** bar (0-based) where the new version starts */
  changeBar: number;
  /** first step of that bar where the two differ */
  changeStep: number;
}

const BASES: Pattern[][] = [
  [
    { kick: [0, 8], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14] },
    { kick: [0, 6, 8], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14] },
  ],
  [
    { kick: [0, 6, 8], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14] },
    { kick: [0, 8, 10], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14] },
    { kick: [0, 10], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14] },
  ],
  [
    { kick: [0, 3, 8, 10], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14] },
    { kick: [0, 6, 10], snare: [4, 12, 15], hat: [0, 2, 4, 6, 8, 10, 12, 14] },
    { kick: [0, 7, 8], snare: [4, 12], hat: [0, 2, 3, 4, 6, 8, 10, 11, 12, 14] },
  ],
  [
    { kick: [0, 3, 6, 10], snare: [4, 12, 14], hat: [0, 2, 4, 6, 7, 8, 10, 12, 14, 15] },
    { kick: [0, 2, 7, 10], snare: [4, 9, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14] },
    { kick: [0, 6, 8, 11], snare: [4, 12, 13], hat: [0, 2, 3, 4, 6, 8, 10, 12, 14] },
  ],
];

const sorted = (a: number[]) => [...a].sort((x, y) => x - y);
const clone = (p: Pattern): Pattern => ({ kick: [...p.kick], snare: [...p.snare], hat: [...p.hat] });

function mutate(rng: Rng, level: number, p: Pattern): Mutation {
  for (let tries = 0; tries < 200; tries++) {
    const r = rng.next();
    if (level === 0) {
      if (r < 0.5) {
        const drum = rng.pick<Drum>(["kick", "snare"]);
        const free = [2, 4, 6, 10, 12, 14].filter((s) => !p[drum].includes(s) && !(drum === "kick" && p.snare.includes(s)));
        if (free.length) return { drum, kind: "add", from: null, to: rng.pick(free) };
      } else {
        const drum = rng.pick<Drum>(["kick", "snare"]);
        const can = p[drum].filter((s) => s !== 0);
        if (can.length) return { drum, kind: "remove", from: rng.pick(can), to: null };
      }
      continue;
    }
    if (level === 1) {
      if (r < 0.6) {
        const can = p.kick.filter((s) => s !== 0);
        const from = rng.pick(can.length ? can : p.kick);
        const to = from + rng.pick([-2, 2]);
        if (to > 0 && to < STEPS && !p.kick.includes(to) && !p.snare.includes(to)) return { drum: "kick", kind: "move", from, to };
      } else {
        const free = [2, 6, 10, 14].filter((s) => !p.kick.includes(s));
        if (free.length) return { drum: "kick", kind: "add", from: null, to: rng.pick(free) };
      }
      continue;
    }
    // levels 2 and 3
    if (r < 0.55) {
      const drum = rng.pick<Drum>(["kick", "snare"]);
      const can = p[drum].filter((s) => s !== 0);
      if (!can.length) continue;
      const from = rng.pick(can);
      const to = from + rng.pick([-1, 1]);
      if (to > 0 && to < STEPS && !p[drum].includes(to)) return { drum, kind: "move", from, to };
    } else if (r < 0.8 || level === 2) {
      const from = rng.pick(p.hat.filter((s) => s !== 0));
      return { drum: "hat", kind: "remove", from, to: null };
    } else {
      const free = Array.from({ length: STEPS }, (_, s) => s).filter((s) => s % 2 === 1 && !p.kick.includes(s));
      if (free.length) return { drum: "kick", kind: "add", from: null, to: rng.pick(free) };
    }
  }
  return { drum: "snare", kind: "remove", from: p.snare[p.snare.length - 1]!, to: null };
}

export function apply(p: Pattern, m: Mutation): Pattern {
  const out = clone(p);
  let lane = out[m.drum].filter((s) => s !== m.from);
  if (m.to !== null) lane = [...lane, m.to];
  out[m.drum] = sorted(lane);
  return out;
}

export function firstDifference(a: Pattern, b: Pattern): number {
  for (let s = 0; s < STEPS; s++) if (DRUMS.some((d) => a[d].includes(s) !== b[d].includes(s))) return s;
  return -1;
}

export function createRounds(seed: string): OddRound[] {
  const rng = createRng(`oddbeat:${seed}`);
  return Array.from({ length: ROUNDS }, (_, i) => {
    const level = (i < 2 ? 0 : i < 5 ? 1 : i < 8 ? 2 : 3) as OddRound["level"];
    const before = clone(rng.pick(BASES[level]!));
    const mutation = mutate(rng, level, before);
    const after = apply(before, mutation);
    return {
      level,
      bpm: level === 3 ? rng.int(112, 122) : rng.int(98, 112),
      before,
      after,
      mutation,
      changeBar: rng.int(2, level === 0 ? 3 : 4),
      changeStep: firstDifference(before, after),
    };
  });
}

export const stepMs = (bpm: number) => 60_000 / bpm / 4;
/** ms from the loop's start until the first different hit sounds. */
export const changeAtMs = (r: OddRound) => (r.changeBar * STEPS + r.changeStep) * stepMs(r.bpm);
/** ms from the loop's start when the round is over unanswered. */
export const giveUpMs = (r: OddRound) => (r.changeBar + CATCH_BARS) * STEPS * stepMs(r.bpm);

export type Outcome = "caught" | "early" | "missed";
export interface Answer {
  outcome: Outcome;
  reaction: number | null;
  points: number;
  quality: number;
  speed: number;
  mult: number;
}

/** Judge a tap at `tapMs` (ms from the loop's start), or null when time ran out. */
export function judgeTap(r: OddRound, tapMs: number | null, streak: number): Answer {
  if (tapMs === null) return { outcome: "missed", reaction: null, points: 0, quality: 0, speed: 0, mult: 1 };
  const reaction = tapMs - changeAtMs(r);
  if (reaction < MIN_REACTION_MS) return { outcome: "early", reaction, points: 0, quality: 0, speed: 0, mult: 1 };
  const speed = speedBonus(reaction, SPEED);
  const mult = comboMultiplier(streak);
  return { outcome: "caught", reaction, speed, mult, points: Math.round((100 + speed) * mult), quality: 0.4 + (0.6 * speed) / SPEED.max };
}
