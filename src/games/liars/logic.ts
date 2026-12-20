import { createRng, type Rng } from "@/platform/rng";
import type { DifficultyId } from "@/platform/types";
import { type PuzzleScore, scorePuzzle } from "@/games/kit/logic-score";

/**
 * Liars: a handful of people, each either always honest or always lying. Each one says one
 * thing about the group. Work out who lies. Puzzles are generated from statement templates and
 * kept only when exactly one honest/liar split fits every statement (all 2^n splits are tried).
 */

export const NAMES = ["Ada", "Bram", "Cleo", "Dev", "Esme", "Finn", "Gus"] as const;
/** People per case, by difficulty. Normal is the daily. */
export const CAST_BY: Record<DifficultyId, number[]> = { easy: [3, 4, 4], normal: [4, 5, 5], hard: [5, 6, 6] };

/** A piece of a statement: plain text, or a person (shown as their name chip). */
export type Part = string | { who: number };

export interface Statement {
  kind: Kind;
  /** Who says it. */
  s: number;
  /** People it is about (indices into the case's cast). */
  who: number[];
  /** A number used by "count". */
  k: number;
}

export type Kind = "liar" | "honest" | "bothLiars" | "oneHonest" | "same" | "differ" | "meToo" | "ifThen" | "count" | "atMost" | "orMe" | "wouldSay" | "moreLiars";

export interface Case {
  /** Index into NAMES for each person. */
  cast: number[];
  /** What each person says. */
  says: Statement[];
  /** The one split that works: true = honest. */
  honest: boolean[];
}

const H = (m: number, i: number) => (m >> i) & 1;
const popcount = (m: number) => {
  let c = 0;
  for (; m; m &= m - 1) c++;
  return c;
};
const NUM = ["no one", "one", "two", "three", "four", "five", "six"];

/** Picks k distinct people other than s. */
const others = (s: number, n: number, k: number, rng: Rng) => rng.shuffle(Array.from({ length: n }, (_, i) => i).filter((i) => i !== s)).slice(0, k);

/** How many people each template is about. */
const ABOUT: Record<Kind, number> = { liar: 1, honest: 1, bothLiars: 2, oneHonest: 2, same: 2, differ: 2, meToo: 1, ifThen: 2, count: 0, atMost: 3, orMe: 1, wouldSay: 1, moreLiars: 0 };

/** Is the statement true, for a split (bitmask: bit i set = person i honest) of n people? */
export function truth(st: Statement, m: number, n: number): boolean {
  const [x = 0, y = 0, z = 0] = st.who;
  switch (st.kind) {
    case "liar": return !H(m, x);
    case "honest": return !!H(m, x);
    case "bothLiars": return !H(m, x) && !H(m, y);
    case "oneHonest": return !!(H(m, x) | H(m, y));
    case "same": return H(m, x) === H(m, y);
    case "differ": return H(m, x) !== H(m, y);
    case "meToo": return H(m, x) === H(m, st.s);
    case "ifThen": return !H(m, x) || !!H(m, y);
    case "count": return n - popcount(m) === st.k;
    case "atMost": return H(m, x) + H(m, y) + H(m, z) <= 1;
    case "orMe": return !H(m, st.s) || !H(m, x);
    // x would say "s is a liar": true when x is honest and s lies, or x lies and s is honest.
    case "wouldSay": return H(m, x) ? !H(m, st.s) : !!H(m, st.s);
    case "moreLiars": return n - popcount(m) > popcount(m);
  }
}

/** The words of a statement, with people as { who } chips. */
export function partsOf(st: Statement): Part[] {
  const w = st.who.map((who): Part => ({ who }));
  const [x, y, z] = [w[0]!, w[1]!, w[2]!];
  switch (st.kind) {
    case "liar": return [x, " is a liar."];
    case "honest": return [x, " always tells the truth."];
    case "bothLiars": return [x, " and ", y, " are both liars."];
    case "oneHonest": return ["At least one of ", x, " and ", y, " is honest."];
    case "same": return [x, " and ", y, " are the same: both honest or both liars."];
    case "differ": return ["Exactly one of ", x, " and ", y, " is lying."];
    case "meToo": return [x, " and I are the same kind."];
    case "ifThen": return ["If ", x, " is honest, then so is ", y, "."];
    case "count": return [`Exactly ${NUM[st.k]} of us ${st.k === 1 ? "is a liar" : "are liars"}.`];
    case "atMost": return ["At most one of ", x, ", ", y, " and ", z, " is honest."];
    case "orMe": return ["Either I'm lying or ", x, " is."];
    case "wouldSay": return ["Ask ", x, " and you'd hear that I'm a liar."];
    case "moreLiars": return ["Most of us are liars."];
  }
}

function make(kind: Kind, s: number, n: number, rng: Rng): Statement | null {
  if (kind === "atMost" && n < 4) return null;
  if (kind === "moreLiars" && n % 2 === 0) return null;
  return { kind, s, who: others(s, n, ABOUT[kind], rng), k: kind === "count" ? rng.int(1, n - 1) : 0 };
}

/** Templates allowed per cast size; the twistier ones (self-reference) come in from 5 people. */
const KINDS_FOR = (n: number): Kind[] => {
  const base: Kind[] = ["liar", "honest", "bothLiars", "oneHonest", "same", "differ", "ifThen", "count", "meToo", "orMe"];
  return n >= 5 ? [...base, "atMost", "wouldSay", "moreLiars"] : n >= 4 ? [...base, "atMost"] : base;
};

/** Every split (as a bitmask, bit i = person i honest) where honest people say true things and liars false ones. */
export function consistentSplits(n: number, says: readonly Statement[]): number[] {
  const out: number[] = [];
  for (let m = 0; m < 1 << n; m++) if (says.every((st, i) => truth(st, m, n) === !!H(m, i))) out.push(m);
  return out;
}

function attempt(n: number, rng: Rng): Case | null {
  const kinds = KINDS_FOR(n);
  const used = new Map<string, number>();
  const says: Statement[] = [];
  for (let s = 0; s < n; s++) {
    let st: Statement | null = null;
    for (let tries = 0; tries < 20 && !st; tries++) {
      const kind = rng.pick(kinds);
      if ((used.get(kind) ?? 0) >= (n >= 5 ? 2 : 1)) continue;
      st = make(kind, s, n, rng);
    }
    if (!st) return null;
    used.set(st.kind, (used.get(st.kind) ?? 0) + 1);
    says.push(st);
  }
  const fits = consistentSplits(n, says);
  if (fits.length !== 1) return null;
  const m = fits[0]!;
  const liars = n - popcount(m);
  if (liars === 0 || liars === n) return null;
  // Everyone's words should matter: dropping any one statement must open up another answer.
  for (let i = 0; i < n; i++) {
    const alt = [];
    for (let x = 0; x < 1 << n; x++) if (says.every((st, j) => j === i || truth(st, x, n) === !!H(x, j))) alt.push(x);
    if (alt.length < 2) return null;
  }
  return { cast: rng.shuffle(NAMES.map((_, i) => i)).slice(0, n).sort((a, b) => a - b), says, honest: Array.from({ length: n }, (_, i) => !!H(m, i)) };
}

export function createCases(seed: string, difficulty: DifficultyId = "normal"): Case[] {
  const rng = createRng(difficulty === "normal" ? `liars:${seed}` : `liars:${difficulty}:${seed}`);
  return CAST_BY[difficulty].map((n) => {
    for (;;) {
      const c = attempt(n, rng);
      if (c) return c;
    }
  });
}

/** Plain text of a statement (for tests and aria labels). */
export const statementText = (c: Case, st: Statement) => partsOf(st).map((p) => (typeof p === "string" ? p : NAMES[c.cast[p.who]!])).join("");

export const WRONG_COST = 80;
export const parMs = (c: Case) => 12_000 + c.cast.length * 11_000;

export function scoreCase(c: Case, solved: boolean, ms: number, wrong: number): PuzzleScore {
  return scorePuzzle({ solved, ms, parMs: parMs(c), mistakes: wrong, mistakeCost: WRONG_COST });
}
