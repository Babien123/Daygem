import { speedBonus } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";
import type { DifficultyId } from "@/platform/types";

/*
 * Groovebox: a short drum loop plays. Rebuild it on an empty step grid by ear: toggle cells
 * until your loop sounds the same, then check. One bar of 8 eighth-note steps; rows are drums.
 */

export const STEPS = 8;
export const ROWS = ["kick", "snare", "hat", "clap"] as const;
export type Row = (typeof ROWS)[number];
/** row -> sorted list of steps that hit */
export type Pattern = Record<Row, number[]>;

export interface GrooveRound {
  rows: Row[];
  target: Pattern;
  bpm: number;
}

const PLAN: Record<DifficultyId, Row[][]> = {
  easy: [["kick"], ["kick"], ["kick", "snare"], ["kick", "snare"], ["kick", "snare"], ["kick", "snare", "hat"]],
  normal: [["kick"], ["kick", "snare"], ["kick", "snare"], ["kick", "snare", "hat"], ["kick", "snare", "hat"], ["kick", "snare", "hat"]],
  hard: [["kick", "snare"], ["kick", "snare", "hat"], ["kick", "snare", "hat"], ["kick", "snare", "hat", "clap"], ["kick", "snare", "hat", "clap"], ["kick", "snare", "hat", "clap"]],
};
export const ROUNDS = 6;

const sorted = (xs: Iterable<number>) => [...new Set(xs)].sort((a, b) => a - b);

function kickFor(rng: Rng, busy: number): number[] {
  // Always on the one, plus 1-3 more hits; busier rounds use off-beats.
  const extra = busy === 0 ? rng.pick([[4], [3], [5], [6]]) : busy === 1 ? rng.pick([[3, 4], [4, 5], [3, 6], [5, 6], [2, 5]]) : rng.pick([[3, 5, 6], [1, 4, 5], [3, 4, 7], [2, 5, 7], [1, 3, 6]]);
  return sorted([0, ...extra]);
}

export function createRounds(seed: string, difficulty: DifficultyId = "normal"): GrooveRound[] {
  const rng = createRng(`groovebox:${seed}:${difficulty}`);
  return PLAN[difficulty].map((rows, i) => {
    const busy = Math.min(2, Math.floor((i * 3) / ROUNDS) + (difficulty === "hard" ? 1 : 0) - (difficulty === "easy" && i < 3 ? 1 : 0));
    const b = Math.max(0, busy);
    const target: Pattern = { kick: [], snare: [], hat: [], clap: [] };
    target.kick = kickFor(rng, b);
    if (rows.includes("snare")) {
      const opts = b === 0 ? [[2, 6], [6], [2]] : b === 1 ? [[2, 6], [2, 7], [2, 5], [6, 7]] : [[2, 6, 7], [2, 5], [1, 6], [2, 4, 7]];
      target.snare = sorted(rng.pick(opts).filter((s) => !target.kick.includes(s)));
      if (target.snare.length === 0) target.snare = [STEPS - 1 - (target.kick.includes(7) ? 1 : 0)].filter((s) => !target.kick.includes(s));
      if (target.snare.length === 0) target.snare = [[1, 2, 3, 5, 7].find((s) => !target.kick.includes(s))!];
    }
    if (rows.includes("hat")) {
      const opts = b <= 1 ? [[0, 2, 4, 6], [1, 3, 5, 7], [0, 2, 4, 6, 7], [1, 3, 5, 6, 7]] : [[0, 1, 2, 4, 6], [1, 3, 4, 5, 7], [0, 2, 3, 6, 7], [1, 2, 3, 5, 7], [0, 3, 4, 7]];
      target.hat = sorted(rng.pick(opts));
    }
    if (rows.includes("clap")) {
      const free = [1, 3, 4, 5, 6, 7].filter((s) => !target.snare.includes(s) && !target.kick.includes(s));
      target.clap = sorted(rng.shuffle(free.length ? free : [3]).slice(0, rng.int(1, 2)));
    }
    const bpm = (difficulty === "easy" ? 88 : difficulty === "hard" ? 104 : 96) + rng.int(0, 6);
    return { rows, target, bpm };
  });
}

export const stepMs = (bpm: number) => 60000 / bpm / 2;
export const loopMs = (bpm: number) => stepMs(bpm) * STEPS;

export const emptyPattern = (): Pattern => ({ kick: [], snare: [], hat: [], clap: [] });

export interface Diff {
  hits: number;
  missed: number;
  extra: number;
  /** 0..1: right cells over (target cells + wrong extras) */
  accuracy: number;
}

export function diffPatterns(target: Pattern, mine: Pattern, rows: readonly Row[]): Diff {
  let hits = 0;
  let missed = 0;
  let extra = 0;
  for (const r of rows) {
    for (const s of target[r]) (mine[r].includes(s) ? hits++ : missed++);
    for (const s of mine[r]) if (!target[r].includes(s)) extra++;
  }
  const total = hits + missed + extra;
  return { hits, missed, extra, accuracy: total ? hits / total : 1 };
}

export interface Answer {
  points: number;
  quality: number;
  accuracy: number;
  perfect: boolean;
  speed: number;
  exact: number;
}

export const SPEED = { max: 25, windowMs: 60_000, fastestMs: 8000, power: 1.2 };

/** Up to 100 for accuracy, 25 for a perfect copy, and up to 25 more for a quick perfect copy. */
export function scoreRound(d: Diff, ms: number): Answer {
  const perfect = d.missed === 0 && d.extra === 0;
  const base = Math.round(100 * d.accuracy ** 1.3);
  const exact = perfect ? 25 : 0;
  const speed = perfect ? speedBonus(ms, SPEED) : 0;
  return { points: base + exact + speed, quality: d.accuracy, accuracy: d.accuracy, perfect, speed, exact };
}

/** "kick:0,4;snare:2,6" — exposed on the stage for bots and tests. */
export const encodePattern = (p: Pattern, rows: readonly Row[]) => rows.map((r) => `${r}:${p[r].join(",")}`).join(";");
