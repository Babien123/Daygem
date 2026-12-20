import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { wordsOf } from "@/games/kit/words-dict";
import { isNice, threeSet } from "@/games/kit/words-extra";
import { createRng, type Rng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";
import { THEMES, type Theme } from "./themes";

/**
 * Hidden: a line of ordinary words hides one themed word across the gaps: "SCAR ROTS" hides
 * CARROT. Read past the spaces, then mark the first and last letter of the hidden word.
 */

export const ROUNDS = 8;
export const ROUND_MS = 35_000;
export const BASE = 100;
export const MISS_COST = 30;
export const MAX_MISSES = 3;
export const SPEED: SpeedCurve = { max: 100, windowMs: 25_000, fastestMs: 2500, power: 1.5 };

/** Per round: words in the line, and how deeply the hidden word must sit. */
export interface Step {
  words: number;
  /** 0: may begin or end with a whole word; 1: at least one end inside a word; 2: both ends inside words */
  depth: 0 | 1 | 2;
}
export const PLAN: readonly Step[] = [
  { words: 4, depth: 0 },
  { words: 4, depth: 1 },
  { words: 5, depth: 1 },
  { words: 5, depth: 1 },
  { words: 6, depth: 2 },
  { words: 6, depth: 2 },
  { words: 7, depth: 2 },
  { words: 7, depth: 2 },
];

export interface Round {
  theme: Theme;
  target: string;
  /** The line of words, all caps. */
  words: string[];
  /** Index of the first letter of the hidden word in the joined line (spaces not counted). */
  start: number;
}

/** Words that read awkwardly in a line even if they are clean. */
const AWKWARD = new Set(["AIDS", "ARSE", "SEXY", "SEXES", "DRUG", "DRUGS", "KILL", "KILLS", "SLAY", "NAZI"]);

let filler: { all: string[]; byEnd: Map<string, string[]>; byStart: Map<string, string[]>; set: Set<string> } | null = null;
function fillers() {
  if (filler) return filler;
  const all = [...threeSet(), ...wordsOf(4, 0), ...wordsOf(5, 0)].filter((w) => isNice(w) && !AWKWARD.has(w)).sort();
  const byEnd = new Map<string, string[]>();
  const byStart = new Map<string, string[]>();
  const add = (m: Map<string, string[]>, k: string, w: string) => {
    const l = m.get(k);
    if (l) l.push(w);
    else m.set(k, [w]);
  };
  for (const w of all)
    for (let k = 1; k <= w.length; k++) {
      add(byEnd, w.slice(-k), w);
      add(byStart, w.slice(0, k), w);
    }
  filler = { all, byEnd, byStart, set: new Set(all) };
  return filler;
}

/** Every place a theme word sits in the joined line. */
export function themeHits(line: string, theme: Theme): { word: string; at: number }[] {
  const out: { word: string; at: number }[] = [];
  for (const w of theme.words) for (let i = line.indexOf(w); i >= 0; i = line.indexOf(w, i + 1)) out.push({ word: w, at: i });
  return out;
}

/** Start offsets of each word in the joined line. */
export function offsets(words: readonly string[]): number[] {
  const out: number[] = [];
  let t = 0;
  for (const w of words) {
    out.push(t);
    t += w.length;
  }
  return out;
}

/** Try to tuck `target` across two (or three) words. Returns the words that carry it and where it starts in the first. */
function carriers(rng: Rng, target: string, depth: Step["depth"]): { words: string[]; start: number } | null {
  const f = fillers();
  const L = target.length;
  const options: { words: string[]; start: number }[] = [];
  const ok = (startsInside: boolean, endsInside: boolean) => (depth === 0 ? true : depth === 1 ? startsInside || endsInside : startsInside && endsInside);
  // Two words: left ends with target[0..k), right starts with target[k..).
  for (let k = 2; k <= L - 2; k++) {
    const lefts = (f.byEnd.get(target.slice(0, k)) ?? []).filter((w) => w !== target.slice(0, k) || depth < 2);
    const rights = (f.byStart.get(target.slice(k)) ?? []).filter((w) => w !== target.slice(k) || depth < 2);
    for (const a of rng.shuffle(lefts).slice(0, 6))
      for (const b of rng.shuffle(rights).slice(0, 6)) {
        if (a === b || !ok(a.length > k, b.length > L - k)) continue;
        options.push({ words: [a, b], start: a.length - k });
      }
  }
  // Three words: a whole short word in the middle.
  if (!options.length || L >= 6)
    for (let k1 = 1; k1 <= L - 4; k1++)
      for (let k2 = k1 + 3; k2 <= L - 1; k2++) {
        const mid = target.slice(k1, k2);
        if (!f.set.has(mid)) continue;
        const lefts = f.byEnd.get(target.slice(0, k1)) ?? [];
        const rights = f.byStart.get(target.slice(k2)) ?? [];
        for (const a of rng.shuffle(lefts).slice(0, 4))
          for (const b of rng.shuffle(rights).slice(0, 4)) {
            if (!ok(a.length > k1, b.length > L - k2)) continue;
            options.push({ words: [a, mid, b], start: a.length - k1 });
          }
      }
  return options.length ? rng.pick(options) : null;
}

function buildRound(rng: Rng, theme: Theme, step: Step, used: Set<string>): Round | null {
  const f = fillers();
  for (const target of rng.shuffle(theme.words.filter((w) => !used.has(w)))) {
    const c = carriers(rng, target, step.depth);
    if (!c) continue;
    for (let attempt = 0; attempt < 12; attempt++) {
      const extra = step.words - c.words.length;
      const before = rng.int(0, extra);
      const pad = Array.from({ length: extra }, () => rng.pick(f.all));
      const words = [...pad.slice(0, before), ...c.words, ...pad.slice(before)];
      if (new Set(words).size !== words.length) continue;
      const line = words.join("");
      const start = offsets(words)[before]! + c.start;
      // Exactly one theme word anywhere in the line, and it is ours: nothing else to stumble on.
      const hits = themeHits(line, theme);
      if (hits.length !== 1 || hits[0]!.word !== target || hits[0]!.at !== start) continue;
      used.add(target);
      return { theme, target, words, start };
    }
  }
  return null;
}

export function createHidden(seed: string): Round[] {
  const rng = createRng(`hidden:${seed}`);
  const used = new Set<string>();
  const order = rng.shuffle(THEMES);
  const rounds: Round[] = [];
  PLAN.forEach((step, i) => {
    // Cycle the themes; fall back to an easier depth only if a theme truly can't hide anything.
    for (let t = 0; t < THEMES.length * 2; t++) {
      const theme = order[(i + t) % order.length]!;
      const r = buildRound(rng, theme, t < THEMES.length ? step : { ...step, depth: 0 }, used);
      if (r) return void rounds.push(r);
    }
    throw new Error(`hidden: no round for ${seed}#${i}`);
  });
  return rounds;
}

/** The letters between two marks (inclusive, either order). */
export function spanOf(line: string, a: number, b: number): { from: number; to: number; text: string } {
  const from = Math.min(a, b);
  const to = Math.max(a, b);
  return { from, to, text: line.slice(from, to + 1) };
}

export const isHit = (r: Round, from: number, to: number) => from === r.start && to === r.start + r.target.length - 1;

export interface Answer extends RoundOutcome {
  solved: boolean;
  misses: number;
  speed: number;
  multiplier: number;
}

export function scoreRound(solved: boolean, ms: number, misses: number, streak: number): Answer {
  if (!solved) return { solved, misses, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const speed = speedBonus(ms, SPEED);
  const multiplier = comboMultiplier(streak);
  const base = Math.max(0, BASE - MISS_COST * misses);
  return { solved, misses, speed, multiplier, points: Math.round((base + speed) * multiplier), quality: Math.max(0.2, (0.5 + (0.5 * speed) / SPEED.max) * (1 - 0.25 * misses)) };
}
