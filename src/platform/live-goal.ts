import type { Neighbour } from "./rank";

/**
 * The next place on the board while you play: "120 to pass Oskar", or "120 to 3rd place". Quiet on purpose. It says nothing until that
 * place is within reach, so whoever is far behind never hears of it. Pure, so it's easy to test.
 */

/** A place on the board and the score it takes. */
export interface Rung {
  rank: number;
  /** Past whoever has a name: one point more than theirs. Otherwise level is enough, since level shares the place. */
  score: number;
  /** Who holds it, when they have picked a name. "Player 4F2A" says less than the place does. */
  name?: string;
}

const GUEST = /^Player [0-9A-F]{4}$/;

interface Board {
  top: readonly Neighbour[];
  me: Neighbour | null;
  near?: readonly Neighbour[];
}

/** Games whose running score goes up and down with the board, so a place passed says nothing yet. */
const UPS_AND_DOWNS: ReadonlySet<string> = new Set(["turncoat"]);

/**
 * The places a run can take, lowest first. With a score on the board only those above it count, since the board
 * keeps your best. Without one it is the top three, the same goal as on the start screen.
 */
export function rungsOf(b: Board | null, gameId: string): Rung[] {
  if (!b || UPS_AND_DOWNS.has(gameId)) return [];
  const best = b.me?.score ?? 0;
  const rows = b.me ? [...(b.near ?? []), ...b.top] : b.top.filter((r) => r.rank <= 3);
  const byRank = new Map<number, Rung>();
  for (const r of rows) {
    // Of several who share a place, the first with a name.
    if (r.you || r.score <= best || byRank.get(r.rank)?.name) continue;
    byRank.set(r.rank, GUEST.test(r.name) ? { rank: r.rank, score: r.score } : { rank: r.rank, score: r.score + 1, name: r.name });
  }
  return [...byRank.values()].sort((x, y) => x.score - y.score);
}

export interface Climb {
  score: number;
  /** How many times the score has gone up. */
  gains: number;
  /** The place within reach, and the score it came within reach at. */
  goal: (Rung & { from: number }) | null;
  /** The best place taken in this run. */
  taken: Rung | null;
}

export const START: Climb = { score: 0, gains: 0, goal: null, taken: null };

/** Within reach: this close to the score it takes... */
const CLOSE = 0.15;
/** ...or no more than about one more answer, counted in what an answer has brought so far. */
const ANSWERS = 1.25;

/**
 * The climb after the score became `score`. A game that gives all its points at once, at the end, never gets
 * past its first gain, and has nothing to show: its result comes a moment later anyway.
 */
export function climb(c: Climb, rungs: readonly Rung[], score: number): Climb {
  const gains = c.gains + (score > c.score ? 1 : 0);
  if (gains < 2) return { ...START, score, gains };
  const next = rungs.find((r) => r.score > score);
  const taken = rungs.findLast((r) => r.score <= score) ?? null;
  let goal: Climb["goal"] = null;
  if (next) {
    const gap = next.score - score;
    // Once shown it stays until it is taken: a line that comes and goes would only disturb.
    if (c.goal?.score === next.score) goal = c.goal;
    else if (gap <= Math.max(next.score * CLOSE, (score / gains) * ANSWERS)) goal = { ...next, from: score };
  }
  return { score, gains, goal, taken };
}
