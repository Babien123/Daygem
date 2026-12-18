import { comboMultiplier } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";
import { WHEELS } from "./wheels";

/**
 * Wheel: eight letters, one in the middle. Make as many words as you can in two minutes.
 * Every word needs the centre letter and at least four letters; letters can be used again.
 */

export const TIME_MS = 120_000;
/** Finding the next word within this long keeps the combo going. */
export const COMBO_MS = 9000;
export const PANGRAM_BONUS = 300;

export interface Puzzle {
  centre: string;
  outer: string[];
  letters: string;
  /** Counted words (common + everyday), sorted. */
  words: string[];
  common: Set<string>;
  bonus: Set<string>;
  total: number;
}

export function createPuzzle(seed: string): Puzzle {
  const rng = createRng(`wheel:${seed}`);
  const [letters, com, rest, bonus] = rng.pick(WHEELS);
  const split = (x: string) => (x ? x.split(" ") : []);
  const words = [...split(com), ...split(rest)].sort();
  const p = {
    centre: letters[0]!,
    outer: rng.shuffle([...letters.slice(1)]),
    letters,
    words,
    common: new Set(split(com)),
    bonus: new Set(split(bonus)),
    total: 0,
  };
  p.total = words.reduce((t, w) => t + wordPoints(w, p.letters), 0);
  return p;
}

export const isPangram = (w: string, letters: string) => [...letters].every((c) => w.includes(c));

/** 4 letters 50, 5 → 80, 6 → 120, 7 → 170, 8+ → 230, plus 300 for using all eight letters. */
export function wordPoints(w: string, letters: string): number {
  const base = [0, 0, 0, 0, 50, 80, 120, 170][w.length] ?? 230;
  return base + (isPangram(w, letters) ? PANGRAM_BONUS : 0);
}

export type Verdict = "ok" | "bonus" | "short" | "centre" | "letters" | "word" | "dupe";
export function judge(p: Puzzle, w: string, found: ReadonlySet<string>): Verdict {
  if (w.length < 4) return "short";
  if ([...w].some((c) => !p.letters.includes(c))) return "letters";
  if (!w.includes(p.centre)) return "centre";
  if (found.has(w)) return "dupe";
  if (p.words.includes(w)) return "ok";
  if (p.bonus.has(w)) return "bonus";
  return "word";
}

export interface Find extends RoundOutcome {
  word: string;
  base: number;
  pangram: boolean;
  multiplier: number;
  at: number;
}

/** Points for a find. `streak` = finds in a row, each within COMBO_MS of the last. */
export function scoreFind(p: Puzzle, word: string, at: number, streak: number): Find {
  const base = wordPoints(word, p.letters);
  const multiplier = comboMultiplier(streak);
  const pangram = isPangram(word, p.letters);
  return { word, base, pangram, multiplier, at, points: Math.round(base * multiplier), quality: pangram ? 1 : Math.min(1, 0.3 + (word.length - 4) * 0.2) };
}

/** Streak a new find would continue: how many finds in a row were each within COMBO_MS of the one before. */
export function streakAt(finds: readonly Find[], now: number, brokeAt: number): number {
  let n = 0;
  let t = now;
  for (let i = finds.length - 1; i >= 0; i--) {
    const f = finds[i]!;
    if (t - f.at > COMBO_MS || f.at < brokeAt) break;
    n++;
    t = f.at;
  }
  return n;
}

export const RANKS = [
  { at: 0, name: "Warming up" },
  { at: 0.08, name: "Good" },
  { at: 0.18, name: "Great" },
  { at: 0.3, name: "Superb" },
  { at: 0.45, name: "Wordsmith" },
  { at: 0.65, name: "Genius" },
] as const;
export function rankOf(points: number, total: number): number {
  const f = total > 0 ? points / total : 0;
  let r = 0;
  RANKS.forEach((x, i) => {
    if (f >= x.at) r = i;
  });
  return r;
}

/** At most `max` rounds for the share pattern: neighbours are merged when there are many finds. */
export function compactRounds(finds: readonly RoundOutcome[], max = 36): RoundOutcome[] {
  if (finds.length <= max) return finds.map(({ quality, points }) => ({ quality, points }));
  const out: RoundOutcome[] = [];
  const per = finds.length / max;
  for (let i = 0; i < max; i++) {
    const part = finds.slice(Math.floor(i * per), Math.floor((i + 1) * per));
    out.push({ points: part.reduce((t, r) => t + r.points, 0), quality: part.reduce((t, r) => t + r.quality, 0) / Math.max(1, part.length) });
  }
  return out;
}
