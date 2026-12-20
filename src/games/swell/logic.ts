import { type AccuracyCurve, judge, type Judged } from "@/games/kit/estimationScore";
import type { SpeedCurve } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";

/**
 * Swell: a reference shape on the left, your shape on the right. Resize yours until its AREA is
 * 2x, 3x, half... of the reference. Our eyes judge size by length, so area is where they lie:
 * a circle with double the area is only 41% wider. Later rounds compare different shapes
 * (make this circle as big as that square).
 *
 * Error is |ln(yours / target)| x 100, roughly "% off" and the same for too big and too small.
 * Shapes are unit-area polygons scaled by a linear factor, so area = scale^2.
 */

export const ROUNDS = 8;
export const ROUND_MS = 16_000;
export const VIEW_W = 120;
export const VIEW_H = 80;
/** centres of the two shapes */
export const REF_C: Pt = [25, 40];
export const YOU_C: Pt = [83, 40];
/** your shape's bounding box may grow up to this, and shrink down to MIN_BOX */
export const MAX_BOX = 70;
export const MIN_BOX = 6;

export type Pt = [number, number];
export type Kind = "circle" | "square" | "triangle" | "hexagon" | "star" | "bar";

export interface Round {
  index: number;
  refKind: Kind;
  youKind: Kind;
  refRot: number;
  youRot: number;
  /** target area as a multiple of the reference area */
  factor: number;
  label: string;
  /** linear scale of the reference (its area is refScale^2) */
  refScale: number;
  /** linear scale your shape starts at, and the right answer */
  startScale: number;
  targetScale: number;
  /** allowed linear scale range for your shape */
  minScale: number;
  maxScale: number;
}

const r3 = (v: number) => Math.round(v * 1000) / 1000;
const r2 = (v: number) => Math.round(v * 100) / 100;

function regular(n: number, phase = -Math.PI / 2): Pt[] {
  return Array.from({ length: n }, (_, i): Pt => {
    const a = phase + (i / n) * Math.PI * 2;
    return [Math.cos(a), Math.sin(a)];
  });
}

export function polyArea(p: readonly Pt[]): number {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const [x1, y1] = p[i]!;
    const [x2, y2] = p[(i + 1) % p.length]!;
    a += x1 * y2 - x2 * y1;
  }
  return Math.abs(a / 2);
}

function rawShape(kind: Kind): Pt[] {
  switch (kind) {
    case "circle":
      return regular(96);
    case "square":
      return [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    case "triangle": {
      // Centred on its centroid, so it grows from its middle.
      return regular(3);
    }
    case "hexagon":
      return regular(6, 0);
    case "star":
      return regular(10).map(([x, y], i): Pt => (i % 2 ? [x * 0.47, y * 0.47] : [x, y]));
    case "bar":
      return [[-2.6, -1], [2.6, -1], [2.6, 1], [-2.6, 1]];
  }
}

/** The shape's outline at area 1, turned by `rot` radians, centred on the origin. */
export function unitShape(kind: Kind, rot = 0): Pt[] {
  const p = rawShape(kind);
  const k = 1 / Math.sqrt(polyArea(p));
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  return p.map(([x, y]): Pt => [(x * c - y * s) * k, (x * s + y * c) * k]);
}

/** Largest bounding-box side of a unit shape. */
export function extent(pts: readonly Pt[]): number {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  return Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
}

/** The outline scaled and moved to `c`, rounded for drawing. */
export function placed(kind: Kind, rot: number, scale: number, c: Pt): Pt[] {
  return unitShape(kind, rot).map(([x, y]): Pt => [r2(c[0] + x * scale), r2(c[1] + y * scale)]);
}

const LABEL: Record<string, string> = { "0.5": "½", "0.333": "⅓", "1": "the same", "1.5": "1½×", "2": "2×", "2.5": "2½×", "3": "3×", "4": "4×" };
export const factorLabel = (f: number) => LABEL[String(r3(f))] ?? `${f}×`;

interface Plan {
  /** [reference, yours]; same kind when both are equal */
  pairs: readonly (readonly [Kind, Kind])[];
  factors: readonly number[];
}

const PLAN: readonly Plan[] = [
  { pairs: [["circle", "circle"], ["square", "square"]], factors: [2] },
  { pairs: [["square", "square"], ["hexagon", "hexagon"], ["circle", "circle"]], factors: [3] },
  { pairs: [["triangle", "triangle"], ["square", "square"], ["circle", "circle"]], factors: [0.5] },
  { pairs: [["square", "circle"], ["circle", "square"], ["hexagon", "triangle"]], factors: [1] },
  { pairs: [["hexagon", "hexagon"], ["triangle", "triangle"], ["star", "star"]], factors: [4, 1.5] },
  { pairs: [["circle", "square"], ["triangle", "circle"], ["square", "hexagon"]], factors: [2, 2.5] },
  { pairs: [["star", "circle"], ["bar", "square"], ["circle", "bar"]], factors: [1] },
  { pairs: [["triangle", "square"], ["bar", "circle"], ["circle", "star"]], factors: [3, 0.333] },
];

const turn = (kind: Kind, rng: Rng) => (kind === "circle" ? 0 : r3(rng.range(-0.5, 0.5)));

function makeRound(index: number, p: Plan, rng: Rng): Round {
  const [refKind, youKind] = rng.pick(p.pairs);
  const factor = rng.pick(p.factors);
  const refRot = turn(refKind, rng);
  const youRot = turn(youKind, rng);
  const eRef = extent(unitShape(refKind, refRot));
  const eYou = extent(unitShape(youKind, youRot));
  // The reference fits its 36-unit slot; the answer stays well inside yours (up to a 44-unit box),
  // so neither the slot nor the slider's end gives the answer away.
  const maxRef = Math.min(36 / eRef, 44 / eYou / Math.sqrt(factor));
  const refScale = r3(maxRef * rng.range(0.78, 1));
  const targetScale = refScale * Math.sqrt(factor);
  const minScale = MIN_BOX / eYou;
  const maxScale = MAX_BOX / eYou;
  // Start clearly too small or clearly too big (either way), never at the answer.
  const up = factor < 0.9 ? rng.next() < 0.75 : rng.next() < 0.3;
  const startScale = Math.max(minScale, Math.min(maxScale, targetScale * (up ? rng.range(1.25, 1.5) : rng.range(0.5, 0.75))));
  return { index, refKind, youKind, refRot, youRot, factor, label: factorLabel(factor), refScale, startScale: r3(startScale), targetScale: r3(targetScale), minScale: r3(minScale), maxScale: r3(maxScale) };
}

export function createRounds(seed: string): Round[] {
  const rng = createRng(`swell:${seed}`);
  return PLAN.map((p, i) => makeRound(i, p, rng));
}

/** One keyboard / button nudge: 2% of area. */
export function nudge(r: Pick<Round, "minScale" | "maxScale">, scale: number, dir: number, big = false): number {
  const k = Math.sqrt(1 + (big ? 0.08 : 0.02)) ** dir;
  return clampScale(r, scale * k);
}

export function clampScale(r: Pick<Round, "minScale" | "maxScale">, scale: number): number {
  return Math.max(r.minScale, Math.min(r.maxScale, scale));
}

/** Your area as a multiple of the reference, e.g. 2.6. */
export function multipleOf(r: Pick<Round, "refScale">, scale: number): number {
  return (scale / r.refScale) ** 2;
}

const CURVE: AccuracyCurve = { perfect: 4, zero: 55 };
export const SPEED: SpeedCurve = { max: 60, windowMs: 11_000, fastestMs: 2500, power: 1.5 };

export interface Mark extends Judged {
  /** your linear scale (null = time ran out untouched) */
  scale: number | null;
  /** signed % of area off the target: + = too big */
  pct: number;
}

export function scoreMark(r: Round, scale: number | null, ms: number, streak: number): Mark {
  if (scale === null) return { ...judge(Infinity, CURVE, { streak }), scale, pct: 0 };
  const ratio = (scale / r.targetScale) ** 2;
  const err = Math.abs(Math.log(ratio)) * 100;
  return { ...judge(err, CURVE, { streak, ms, speed: SPEED }), scale, pct: r2((ratio - 1) * 100) };
}
