import { type GlyphColour, type GlyphShape, SHAPE_LABEL } from "@/games/kit/memory-glyphs";
import { comboMultiplier, speedBonus } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Snapshot: a scene of symbols on a small grid shows for a few seconds, then three questions
 * about it. Every question is built from the scene itself, so its answer is always unambiguous:
 * "the star" is only asked about when there is exactly one star, and so on.
 */

export const SHAPES: readonly GlyphShape[] = ["circle", "square", "triangle", "star", "heart", "diamond", "moon", "bolt"];
/** Colours you can name at a glance, even on a dim phone screen: no orange/yellow or red/pink pairs. */
export const COLOURS: readonly GlyphColour[] = ["red", "yellow", "green", "blue", "purple"];

export const PLAN = [
  { cols: 3, rows: 3, items: 4, showMs: 4200 },
  { cols: 3, rows: 3, items: 5, showMs: 4000 },
  { cols: 3, rows: 3, items: 5, showMs: 3600 },
  { cols: 3, rows: 3, items: 6, showMs: 3600 },
  { cols: 4, rows: 3, items: 6, showMs: 3800 },
  { cols: 4, rows: 3, items: 7, showMs: 3600 },
  { cols: 4, rows: 3, items: 8, showMs: 3400 },
  { cols: 4, rows: 3, items: 8, showMs: 3000 },
] as const;
export const QUESTIONS_PER_SCENE = 3;
export const ANSWER_MS = 9000;

export interface Item {
  shape: GlyphShape;
  colour: GlyphColour;
}

export type Kind = "colour" | "shape" | "countShape" | "countColour" | "where" | "what";

export interface Choice {
  shape: GlyphShape | null;
  colour: GlyphColour | null;
  count: number;
}

export interface Question {
  kind: Kind;
  text: string;
  /** The subject shown next to the text. */
  shape: GlyphShape | null;
  colour: GlyphColour | null;
  /** "what": the highlighted cell. -1 otherwise. */
  cell: number;
  options: Choice[];
  /** Index into options; for "where", the cell index. */
  answer: number;
}

export interface Scene {
  index: number;
  cols: number;
  rows: number;
  cells: (Item | null)[];
  showMs: number;
  questions: Question[];
}

const choice = (c: Partial<Choice>): Choice => ({ shape: c.shape ?? null, colour: c.colour ?? null, count: c.count ?? -1 });

function withAnswer(rng: Rng, right: Choice, others: Choice[]): { options: Choice[]; answer: number } {
  const options = rng.shuffle([right, ...others.slice(0, 3)]);
  return { options, answer: options.indexOf(right) };
}

const plural = (shape: GlyphShape) => (SHAPE_LABEL[shape] === "cross" ? "crosses" : `${SHAPE_LABEL[shape]}s`);

function makeQuestion(rng: Rng, kind: Kind, cells: (Item | null)[]): Question | null {
  const items = cells.filter((c): c is Item => c !== null);
  const shapeCount = (s: GlyphShape) => items.filter((i) => i.shape === s).length;
  const colourCount = (c: GlyphColour) => items.filter((i) => i.colour === c).length;
  const base = { shape: null, colour: null, cell: -1 };
  if (kind === "colour") {
    const unique = items.filter((i) => shapeCount(i.shape) === 1);
    if (!unique.length) return null;
    const it = rng.pick(unique);
    const present = rng.shuffle([...new Set(items.map((i) => i.colour))].filter((c) => c !== it.colour));
    const rest = rng.shuffle(COLOURS.filter((c) => c !== it.colour && !present.includes(c)));
    const { options, answer } = withAnswer(rng, choice({ colour: it.colour }), [...present, ...rest].map((c) => choice({ colour: c })));
    return { ...base, kind, text: `What colour was the ${SHAPE_LABEL[it.shape]}?`, shape: it.shape, options, answer };
  }
  if (kind === "shape") {
    const unique = items.filter((i) => colourCount(i.colour) === 1);
    if (!unique.length) return null;
    const it = rng.pick(unique);
    const present = rng.shuffle([...new Set(items.map((i) => i.shape))].filter((s) => s !== it.shape));
    const rest = rng.shuffle(SHAPES.filter((s) => s !== it.shape && !present.includes(s)));
    const { options, answer } = withAnswer(rng, choice({ shape: it.shape }), [...present, ...rest].map((s) => choice({ shape: s })));
    return { ...base, kind, text: `Which shape was ${it.colour}?`, colour: it.colour, options, answer };
  }
  if (kind === "countShape" || kind === "countColour") {
    let n: number;
    let q: Omit<Question, "options" | "answer">;
    if (kind === "countShape") {
      // Mostly shapes in the scene, sometimes one that isn't (answer 0).
      const pool = rng.next() < 0.2 ? SHAPES : [...new Set(items.map((i) => i.shape))];
      const s = rng.pick(pool);
      n = shapeCount(s);
      q = { ...base, kind, text: `How many ${plural(s)}?`, shape: s };
    } else {
      const c = rng.pick([...new Set(items.map((i) => i.colour))]);
      n = colourCount(c);
      q = { ...base, kind, text: `How many ${c} things?`, colour: c };
    }
    const lo = n <= 3 ? 0 : n - 2;
    const options = [lo, lo + 1, lo + 2, lo + 3].map((k) => choice({ count: k }));
    return { ...q, options, answer: n - lo };
  }
  if (kind === "where") {
    const idx = cells.map((c, i) => (c ? i : -1)).filter((i) => i >= 0);
    const cell = rng.pick(idx);
    const it = cells[cell]!;
    return { ...base, kind, text: `Where was the ${it.colour} ${SHAPE_LABEL[it.shape]}?`, shape: it.shape, colour: it.colour, options: [], answer: cell };
  }
  // what
  const idx = cells.map((c, i) => (c ? i : -1)).filter((i) => i >= 0);
  const cell = rng.pick(idx);
  const it = cells[cell]!;
  const others = rng.shuffle(items.filter((i) => i !== it)).map((i) => choice(i));
  // Near-lures: same shape in another colour, if there aren't enough items.
  const lures = rng.shuffle(COLOURS.filter((c) => c !== it.colour)).map((c) => choice({ shape: it.shape, colour: c }));
  const seen = new Set<string>();
  const pool = [...others, ...lures].filter((c) => {
    const k = `${c.shape}|${c.colour}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  const { options, answer } = withAnswer(rng, choice(it), pool);
  return { ...base, kind, text: "What was here?", cell, options, answer };
}

export function createScenes(seed: string): Scene[] {
  const rng = createRng(`snapshot:${seed}`);
  return PLAN.map((p, index) => {
    const n = p.cols * p.rows;
    // Small pools force repeats, so counting and "the one red thing" are real questions.
    const shapePool = rng.shuffle(SHAPES).slice(0, Math.max(3, p.items - 2));
    const colourPool = rng.shuffle(COLOURS).slice(0, Math.max(3, p.items - 2));
    const used = new Set<string>();
    const items: Item[] = [];
    while (items.length < p.items) {
      const it = { shape: rng.pick(shapePool), colour: rng.pick(colourPool) };
      const k = `${it.shape}|${it.colour}`;
      if (used.has(k)) continue;
      used.add(k);
      items.push(it);
    }
    const spots = rng.shuffle(Array.from({ length: n }, (_, i) => i)).slice(0, p.items);
    const cells: (Item | null)[] = Array.from({ length: n }, () => null);
    spots.forEach((s, k) => (cells[s] = items[k]!));
    // Three different kinds, in a varied order; counting at most once per scene.
    const kinds = rng.shuffle<Kind>(["colour", "shape", rng.next() < 0.5 ? "countShape" : "countColour", "where", "what"]);
    const questions: Question[] = [];
    for (const k of kinds) {
      if (questions.length >= QUESTIONS_PER_SCENE) break;
      const q = makeQuestion(rng, k, cells);
      if (q) questions.push(q);
    }
    return { index, cols: p.cols, rows: p.rows, cells, showMs: p.showMs, questions };
  });
}

export interface Reply extends RoundOutcome {
  right: boolean;
  base: number;
  speed: number;
  multiplier: number;
}

export function scoreReply(right: boolean, ms: number, streak: number): Reply {
  if (!right) return { right, base: 0, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const base = 100;
  const speed = speedBonus(ms, { max: 60, windowMs: 6000, fastestMs: 600, power: 1.5 });
  const multiplier = comboMultiplier(streak);
  return { right, base, speed, multiplier, points: Math.round((base + speed) * multiplier), quality: 1 };
}

export const PERFECT_SCENE = 60;
