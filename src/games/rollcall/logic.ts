import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";
import { SETS } from "./data";

/**
 * Roll Call: a complete set answers its names, but one member (later two) is absent. Name them.
 * No options to pick from: pure recall, typed. Spelling slips are forgiven.
 */

export const ROUNDS = 8;
export const SINGLE_MS = 35_000;
export const DOUBLE_MS = 50_000;
export const FOUND = 100;
export const WRONG_COST = 10;
const SPEED: SpeedCurve = { max: 50, windowMs: SINGLE_MS, fastestMs: 3500, power: 1.4 };
/** Rounds with two absentees (the last few). */
const DOUBLES = 3;

export interface Member {
  name: string;
  keys: string[];
}

export interface Round {
  index: number;
  label: string;
  ordered: boolean;
  /** Members in display order. */
  members: Member[];
  /** Indexes into `members` that are absent. */
  missing: number[];
  ms: number;
}

/** Lowercase, no accents, letters and digits only. */
export function norm(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function distance(a: string, b: string): number {
  if (a === b) return 0;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0]!;
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j]!;
      prev[j] = Math.min(prev[j]! + 1, prev[j - 1]! + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return prev[b.length]!;
}

/** Typos forgiven: none for short names, one slip from 5 letters, two from 9. */
export const slack = (key: string) => (key.length >= 9 ? 2 : key.length >= 5 ? 1 : 0);

/** Which member (index) the typed text names, or -1. Exact beats fuzzy; a tie between members is no match. */
export function matchMember(members: readonly Member[], typed: string): number {
  const t = norm(typed);
  if (!t) return -1;
  let best = -1;
  let bestD = Infinity;
  let tie = false;
  members.forEach((m, i) => {
    for (const k of m.keys) {
      const d = distance(t, k);
      if (d > slack(k)) continue;
      if (d < bestD) {
        bestD = d;
        best = i;
        tie = false;
      } else if (d === bestD && best !== i) tie = true;
    }
  });
  return tie ? -1 : best;
}

export function createRounds(seed: string): Round[] {
  const rng = createRng(`rollcall:${seed}`);
  const singles = rng.shuffle(SETS.map((_, i) => i));
  const rounds: Round[] = [];
  const usedSets = new Set<number>();
  for (let index = 0; index < ROUNDS; index++) {
    const double = index >= ROUNDS - DOUBLES;
    const si = singles.find((i) => !usedSets.has(i) && SETS[i]!.members.length >= (double ? 5 : 3) && (index > 1 || SETS[i]!.members.length >= 4))!;
    usedSets.add(si);
    const set = SETS[si]!;
    const members = set.members.map((m) => ({ name: m[0]!, keys: [...new Set(m.map(norm))] }));
    const shown = set.ordered ? members : rng.shuffle(members);
    const missing = rng.shuffle(shown.map((_, i) => i)).slice(0, double ? 2 : 1).sort((a, b) => a - b);
    rounds.push({ index, label: set.label, ordered: !!set.ordered, members: shown, missing, ms: double ? DOUBLE_MS : SINGLE_MS });
  }
  return rounds;
}

export interface Answer extends RoundOutcome {
  found: number;
  of: number;
  hints: number;
  wrong: number;
  speed: number;
  multiplier: number;
}

/**
 * A finished round. `found[i]` holds the ms at which the i-th absentee was named (or null), `hinted[i]`
 * whether its first letter was shown. Hints halve that name's points; wrong guesses cost 10 each.
 */
export function scoreRound(found: readonly (number | null)[], hinted: readonly boolean[], wrong: number, streak: number, ms = SINGLE_MS): Answer {
  const curve = { ...SPEED, windowMs: ms };
  let base = 0;
  let speed = 0;
  found.forEach((at, i) => {
    if (at === null) return;
    const sp = speedBonus(at / found.length, curve);
    const half = hinted[i] ? 0.5 : 1;
    base += FOUND * half;
    speed += Math.round(sp * half);
  });
  const n = found.filter((x) => x !== null).length;
  const hints = hinted.filter(Boolean).length;
  const clean = n === found.length && hints === 0 && wrong === 0;
  const multiplier = clean ? comboMultiplier(streak) : 1;
  const points = Math.max(0, Math.round((base + speed) * multiplier) - wrong * WRONG_COST);
  const quality = found.length ? found.reduce<number>((q, at, i) => q + (at === null ? 0 : hinted[i] ? 0.5 : 1), 0) / found.length : 0;
  return { found: n, of: found.length, hints, wrong, speed, multiplier, points, quality: Math.max(0, quality - wrong * 0.05) };
}
