import { comboMultiplier } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Tube: gems drop one by one into a narrow covered tube, and now and then the top gem is lifted
 * back out. You can only ever see a gem as it goes in or comes out, so you have to keep the whole
 * stack in your head. Then two questions about what is inside: "third from the top?", "just below
 * the green?", "how many blue?". Every question is checked to have exactly one right answer.
 */

/** Each colour has its own cut, so the colours never depend on colour vision alone. */
export const GEMS = [
  { id: "red", hex: "#ff5d5d", shape: "circle" },
  { id: "yellow", hex: "#ffd84d", shape: "triangle" },
  { id: "green", hex: "#5fd98a", shape: "square" },
  { id: "blue", hex: "#4dabf7", shape: "diamond" },
  { id: "purple", hex: "#b18cff", shape: "hexagon" },
  { id: "white", hex: "#eceaf2", shape: "star" },
] as const;
export type GemId = (typeof GEMS)[number]["id"];
export const GEM_BY_ID = Object.fromEntries(GEMS.map((g) => [g.id, g])) as Record<GemId, (typeof GEMS)[number]>;

export interface Step {
  kind: "drop" | "lift";
  gem: GemId;
}

export type QuestionKind = "top" | "bottom" | "fromTop" | "fromBottom" | "below" | "above" | "count";

export interface Question {
  kind: QuestionKind;
  text: string;
  /** Position for fromTop/fromBottom (1 = the end itself), the reference gem for below/above/count. */
  n: number;
  ref: GemId | null;
  /** "colour": answer is a gem id from `options`. "number": answer is a count. */
  answerType: "colour" | "number";
  answer: GemId | number;
  /** Index into the final stack (bottom = 0) that the answer points at, -1 for counts. */
  slot: number;
}

export interface Tube {
  index: number;
  colours: GemId[];
  steps: Step[];
  /** Final contents, bottom first. */
  stack: GemId[];
  stepMs: number;
  questions: Question[];
}

/** [drops, lifts, colours, ms per step] per tube. */
export const PLAN: readonly (readonly [number, number, number, number])[] = [
  [4, 0, 4, 950],
  [5, 0, 4, 900],
  [5, 1, 5, 880],
  [6, 1, 5, 840],
  [6, 2, 5, 800],
  [7, 2, 6, 760],
  [8, 3, 6, 720],
  [9, 3, 6, 680],
];
export const QUESTIONS = 2;

const ORD = ["", "", "2nd", "3rd", "4th", "5th", "6th", "7th"];

function stepsFor(rng: Rng, drops: number, lifts: number, colours: GemId[]): { steps: Step[]; stack: GemId[] } {
  // Lifts never empty the tube and never come first, so there is always something to track.
  const kinds: ("drop" | "lift")[] = [];
  let d = drops;
  let l = lifts;
  let height = 0;
  while (d > 0 || l > 0) {
    const canLift = l > 0 && height >= 2 && kinds.length >= 2 && kinds[kinds.length - 1] !== "lift";
    // Lift with a chance that keeps lifts spread over the run; force them near the end if needed.
    const mustLift = canLift && d <= l;
    const lift = canLift && (mustLift || rng.next() < l / (d + l + 1));
    if (lift) {
      kinds.push("lift");
      l--;
      height--;
    } else if (d > 0) {
      kinds.push("drop");
      d--;
      height++;
    } else {
      // Only lifts left but they can't happen yet: add a drop to make room, keep counts honest.
      kinds.push("drop");
      height++;
    }
  }
  const steps: Step[] = [];
  const stack: GemId[] = [];
  for (const k of kinds) {
    if (k === "drop") {
      // No three of the same in a row, so the stack stays readable.
      let g = rng.pick(colours);
      while (stack.length >= 2 && stack[stack.length - 1] === g && stack[stack.length - 2] === g) g = rng.pick(colours);
      stack.push(g);
      steps.push({ kind: "drop", gem: g });
    } else steps.push({ kind: "lift", gem: stack.pop()! });
  }
  return { steps, stack };
}

/** Every question that has one clear answer for this stack, for the difficulty of tube `t`. */
export function candidates(stack: readonly GemId[], colours: readonly GemId[], t: number): Question[] {
  const n = stack.length;
  const out: Question[] = [];
  const colour = (kind: QuestionKind, text: string, slot: number, extra: Partial<Question> = {}): Question => ({
    kind,
    text,
    n: 0,
    ref: null,
    answerType: "colour",
    answer: stack[slot]!,
    slot,
    ...extra,
  });
  if (t < 4) {
    out.push(colour("top", "Which colour is on top?", n - 1));
    out.push(colour("bottom", "Which colour is at the bottom?", 0));
  }
  const maxK = Math.min(n - 1, t < 2 ? 2 : t < 5 ? 3 : 4);
  for (let k = 2; k <= maxK; k++) {
    out.push(colour("fromTop", `Which colour is ${ORD[k]} from the top?`, n - k, { n: k }));
    out.push(colour("fromBottom", `Which colour is ${ORD[k]} from the bottom?`, k - 1, { n: k }));
  }
  if (t >= 2) {
    for (const c of colours) {
      const at = stack.flatMap((g, i) => (g === c ? [i] : []));
      if (at.length !== 1) continue;
      const i = at[0]!;
      if (i > 0) out.push(colour("below", `What is just below the ${c}?`, i - 1, { ref: c }));
      if (i < n - 1) out.push(colour("above", `What is just above the ${c}?`, i + 1, { ref: c }));
    }
  }
  if (t >= 3) {
    for (const c of colours) {
      const count = stack.filter((g) => g === c).length;
      if ((count >= 2 && count <= 4) || (t >= 5 && count === 0)) out.push({ kind: "count", text: `How many ${c} gems are in the tube?`, n: 0, ref: c, answerType: "number", answer: count, slot: -1 });
    }
  }
  return out;
}

export function createTubes(seed: string): Tube[] {
  const rng = createRng(`tube:${seed}`);
  return PLAN.map(([drops, lifts, nColours, stepMs], index) => {
    const colours = rng.shuffle(GEMS.map((g) => g.id)).slice(0, nColours);
    const { steps, stack } = stepsFor(rng, drops, lifts, colours);
    const pool = rng.shuffle(candidates(stack, colours, index));
    // Two different kinds, and never two questions pointing at the same gem.
    const questions: Question[] = [];
    for (const q of pool) {
      if (questions.length >= QUESTIONS) break;
      if (questions.some((x) => x.kind === q.kind || (q.slot >= 0 && x.slot === q.slot))) continue;
      questions.push(q);
    }
    for (const q of pool) {
      if (questions.length >= QUESTIONS) break;
      if (!questions.includes(q) && !questions.some((x) => q.slot >= 0 && x.slot === q.slot)) questions.push(q);
    }
    return { index, colours, steps, stack, stepMs, questions };
  });
}

/** Count answers offered: 0..4. */
export const COUNT_OPTIONS = [0, 1, 2, 3, 4] as const;

export interface Answer extends RoundOutcome {
  right: boolean;
  multiplier: number;
  given: GemId | number | null;
}

export const BASE = 100;
/** Bonus for getting both questions about a tube right. */
export const CLEAN_BONUS = 60;

export function scoreAnswer(q: Question, given: GemId | number | null, streak: number): Answer {
  const right = given !== null && given === q.answer;
  if (!right) return { right, multiplier: 1, points: 0, quality: 0, given };
  const multiplier = comboMultiplier(streak);
  return { right, multiplier, points: Math.round(BASE * multiplier), quality: 1, given };
}
