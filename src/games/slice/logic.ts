import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";
import type { DifficultyId, RoundOutcome } from "@/platform/types";

/**
 * Slice: a solid and a flat glass sheet through it. What shape is the cut, seen face on? The cut is
 * drawn in perspective, so the trap is to pick what it looks like on screen rather than its true
 * shape. Every solid is convex, so every cut is one convex polygon, worked out exactly.
 */

export type V3 = readonly [number, number, number];
export type V2 = readonly [number, number];

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const addV = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a: V3): V3 => mul(a, 1 / len(a));
const EPS = 1e-6;

export interface Solid {
  name: string;
  verts: V3[];
}

const ring = (n: number, r: number, z: number, phase = 0): V3[] => Array.from({ length: n }, (_, i) => [Math.cos(phase + (i * 2 * Math.PI) / n) * r, Math.sin(phase + (i * 2 * Math.PI) / n) * r, z] as V3);
const box = (a: number, b: number, c: number): V3[] => [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => [x * a, y * b, z * c] as V3)));

export const SOLIDS: Record<string, Solid> = {
  cube: { name: "cube", verts: box(1, 1, 1) },
  bar: { name: "box", verts: box(1.45, 0.75, 0.75) },
  pyramid: { name: "pyramid", verts: [...ring(4, 1.35, -0.75, Math.PI / 4), [0, 0, 1.15]] },
  tetra: { name: "tetrahedron", verts: [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map((v) => mul(v as unknown as V3, 0.95)) },
  prism: { name: "prism", verts: [...ring(3, 1.15, -1, Math.PI / 2), ...ring(3, 1.15, 1, Math.PI / 2)] },
  hexprism: { name: "hexagonal prism", verts: [...ring(6, 1.1, -0.8), ...ring(6, 1.1, 0.8)] },
  octa: { name: "octahedron", verts: [[1.3, 0, 0], [-1.3, 0, 0], [0, 1.3, 0], [0, -1.3, 0], [0, 0, 1.3], [0, 0, -1.3]] },
};

/** Faces of the convex hull of distinct points, each ordered anticlockwise seen from outside, with its outward normal. */
function hull(pts: readonly V3[]): { faces: number[][]; normals: V3[] } {
  const faces: number[][] = [];
  const normals: V3[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < pts.length; i++)
    for (let j = i + 1; j < pts.length; j++)
      for (let k = j + 1; k < pts.length; k++) {
        const c = cross(sub(pts[j]!, pts[i]!), sub(pts[k]!, pts[i]!));
        if (len(c) < 1e-6) continue;
        let n = unit(c);
        let d = dot(n, pts[i]!);
        const s = pts.map((p) => dot(n, p) - d);
        if (!s.every((v) => v <= 1e-5)) {
          if (!s.every((v) => v >= -1e-5)) continue;
          n = mul(n, -1);
          d = -d;
        }
        const key = `${n.map((v) => v.toFixed(3)).join(",")}|${d.toFixed(3)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const on = pts.map((p, idx) => [p, idx] as const).filter(([p]) => Math.abs(dot(n, p) - d) < 1e-5);
        const cen = mul(on.reduce<V3>((acc, [p]) => addV(acc, p), [0, 0, 0]), 1 / on.length);
        const u = unit(sub(on[0]![0], cen));
        const w = cross(n, u);
        const ang = (p: V3) => Math.atan2(dot(sub(p, cen), w), dot(sub(p, cen), u));
        on.sort((a, b) => ang(a[0]) - ang(b[0]));
        faces.push(on.map(([, idx]) => idx));
        normals.push(n);
      }
  return { faces, normals };
}

/** Convex hull of any points (duplicates dropped): its points, faces and outward normals. */
export function hullOf(points: readonly V3[]) {
  const pts: V3[] = [];
  for (const p of points) if (!pts.some((q) => len(sub(p, q)) < 1e-4)) pts.push(p);
  return { points: pts, ...hull(pts) };
}

export function edgesOf(faces: number[][]): [number, number][] {
  const out = new Map<string, [number, number]>();
  for (const f of faces) for (let i = 0; i < f.length; i++) {
    const a = f[i]!;
    const b = f[(i + 1) % f.length]!;
    out.set(a < b ? `${a},${b}` : `${b},${a}`, a < b ? [a, b] : [b, a]);
  }
  return [...out.values()];
}

/** The cut polygon (3D points in order) where the plane n·p = d meets the solid. */
export function section(verts: readonly V3[], n: V3, d: number): V3[] {
  const { points, faces } = hullOf(verts);
  const hits: V3[] = [];
  for (const [a, b] of edgesOf(faces)) {
    const A = points[a]!;
    const B = points[b]!;
    const sa = dot(n, A) - d;
    const sb = dot(n, B) - d;
    if (Math.abs(sa) < EPS) hits.push(A);
    if (Math.abs(sb) < EPS) hits.push(B);
    if (sa * sb < 0 && Math.abs(sa) > EPS && Math.abs(sb) > EPS) hits.push(addV(A, mul(sub(B, A), sa / (sa - sb))));
  }
  const pts: V3[] = [];
  for (const p of hits) if (!pts.some((q) => len(sub(p, q)) < 1e-5)) pts.push(p);
  if (pts.length < 3) return pts;
  const [u, v] = basis(n);
  const cen = mul(pts.reduce<V3>((acc, p) => addV(acc, p), [0, 0, 0]), 1 / pts.length);
  return pts.sort((p, q) => Math.atan2(dot(sub(p, cen), v), dot(sub(p, cen), u)) - Math.atan2(dot(sub(q, cen), v), dot(sub(q, cen), u)));
}

/** Two unit vectors spanning the plane with normal n. */
export function basis(n: V3): [V3, V3] {
  const helper: V3 = Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  const u = unit(cross(helper, n));
  return [u, cross(n, u)];
}

/** The two pieces a cut leaves: points on the far (+n) side and the near side, each with the cut. */
export function pieces(verts: readonly V3[], n: V3, d: number, cut: readonly V3[]): [V3[], V3[]] {
  return [[...verts.filter((p) => dot(n, p) - d > EPS), ...cut], [...verts.filter((p) => dot(n, p) - d < -EPS), ...cut]];
}

export interface View {
  yaw: number;
  pitch: number;
}
/** Orthographic camera: [screen x, screen y (down), depth (bigger is farther)]. */
export function project(p: V3, v: View): [number, number, number] {
  const cy = Math.cos(v.yaw);
  const sy = Math.sin(v.yaw);
  const x1 = p[0] * cy - p[1] * sy;
  const y1 = p[0] * sy + p[1] * cy;
  const cp = Math.cos(v.pitch);
  const sp = Math.sin(v.pitch);
  return [x1, -(p[2] * cp + y1 * sp), y1 * cp - p[2] * sp];
}
/** Direction toward the camera, in world space. */
export function toCamera(v: View): V3 {
  // depth = y1*cos(p) - z*sin(p); the camera sits at -depth.
  const cp = Math.cos(v.pitch);
  const sp = Math.sin(v.pitch);
  const cy = Math.cos(v.yaw);
  const sy = Math.sin(v.yaw);
  // y1 = x*sy + y*cy, so d(depth)/d(x,y,z) = (sy*cp, cy*cp, -sp); toward camera is the negative.
  return [-sy * cp, -cy * cp, sp];
}

/** True shape of a cut: 2D coordinates in the plane. */
export const flatten = (cut: readonly V3[], n: V3): V2[] => {
  const [u, v] = basis(n);
  return cut.map((p) => [dot(p, u), dot(p, v)] as V2);
};

/** Centre, scale to radius 1 and turn by `angle`. */
export function normalize2(poly: readonly V2[], angle = 0): V2[] {
  const cx = poly.reduce((a, p) => a + p[0], 0) / poly.length;
  const cy = poly.reduce((a, p) => a + p[1], 0) / poly.length;
  const r = Math.max(...poly.map((p) => Math.hypot(p[0] - cx, p[1] - cy)));
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return poly.map(([x, y]) => {
    const X = (x - cx) / r;
    const Y = (y - cy) / r;
    return [Math.round((X * c - Y * s) * 1000) / 1000, Math.round((X * s + Y * c) * 1000) / 1000] as V2;
  });
}

function profile(poly: readonly V2[]) {
  const n = poly.length;
  const sides = poly.map((p, i) => Math.hypot(poly[(i + 1) % n]![0] - p[0], poly[(i + 1) % n]![1] - p[1]));
  const per = sides.reduce((a, b) => a + b, 0);
  const angles = poly.map((p, i) => {
    const a = poly[(i + n - 1) % n]!;
    const b = poly[(i + 1) % n]!;
    const v1 = [a[0] - p[0], a[1] - p[1]];
    const v2 = [b[0] - p[0], b[1] - p[1]];
    return (Math.acos(Math.max(-1, Math.min(1, (v1[0]! * v2[0]! + v1[1]! * v2[1]!) / (Math.hypot(v1[0]!, v1[1]!) * Math.hypot(v2[0]!, v2[1]!))))) * 180) / Math.PI;
  });
  return { sides: sides.map((x) => x / per), angles };
}

/** How different two shapes are, ignoring position, size, turning and mirroring (≥ 1: clearly different). */
export function shapeDistance(a: readonly V2[], b: readonly V2[]): number {
  if (a.length !== b.length) return 99;
  const pa = profile(a);
  const pb = profile(b);
  const n = a.length;
  let best = Infinity;
  for (const dir of [1, -1])
    for (let sh = 0; sh < n; sh++) {
      let worst = 0;
      for (let i = 0; i < n; i++) {
        const j = (((dir * i + sh) % n) + n) % n;
        // Side i runs from vertex i to i+1; mirrored, it lines up with side j-1.
        const js = dir === 1 ? j : (j - 1 + n) % n;
        worst = Math.max(worst, Math.abs(pa.angles[i]! - pb.angles[j]!) / 11, Math.abs(pa.sides[i]! - pb.sides[js]!) / 0.045);
      }
      best = Math.min(best, worst);
    }
  return best;
}

export interface Round {
  index: number;
  solid: string;
  label: string;
  verts: V3[];
  n: V3;
  d: number;
  cut: V3[];
  view: View;
  options: V2[][];
  correct: number;
  ms: number;
}

export const ROUNDS = 10;
type Plan = { solids: string[]; jitter: number };
export const PLANS: Record<DifficultyId, Plan[]> = {
  easy: [
    { solids: ["cube"], jitter: 0 },
    { solids: ["cube", "bar"], jitter: 0 },
    { solids: ["pyramid", "prism"], jitter: 0 },
    { solids: ["cube", "hexprism"], jitter: 0 },
    { solids: ["bar", "prism"], jitter: 0.1 },
    { solids: ["pyramid", "tetra"], jitter: 0 },
    { solids: ["cube"], jitter: 0.15 },
    { solids: ["hexprism", "octa"], jitter: 0 },
    { solids: ["prism", "bar"], jitter: 0.15 },
    { solids: ["cube", "tetra"], jitter: 0.1 },
  ],
  normal: [
    { solids: ["cube"], jitter: 0 },
    { solids: ["bar", "prism"], jitter: 0 },
    { solids: ["pyramid", "tetra"], jitter: 0.1 },
    { solids: ["cube"], jitter: 0.2 },
    { solids: ["hexprism", "octa"], jitter: 0.1 },
    { solids: ["tetra", "pyramid"], jitter: 0.2 },
    { solids: ["cube", "bar"], jitter: 0.3 },
    { solids: ["prism", "hexprism"], jitter: 0.25 },
    { solids: ["octa", "pyramid"], jitter: 0.25 },
    { solids: ["cube", "tetra"], jitter: 0.35 },
  ],
  hard: [
    { solids: ["cube"], jitter: 0.2 },
    { solids: ["tetra", "octa"], jitter: 0.2 },
    { solids: ["hexprism", "pyramid"], jitter: 0.3 },
    { solids: ["cube", "bar"], jitter: 0.4 },
    { solids: ["octa", "prism"], jitter: 0.35 },
    { solids: ["tetra", "pyramid"], jitter: 0.4 },
    { solids: ["cube", "hexprism"], jitter: 0.45 },
    { solids: ["octa", "tetra"], jitter: 0.45 },
    { solids: ["prism", "bar"], jitter: 0.5 },
    { solids: ["cube", "octa"], jitter: 0.5 },
  ],
};

const NICE: V3[] = [[0, 0, 1], [1, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 1], [0, 1, 1], [1, 1, 1], [1, -1, 1], [1, 1, 2], [2, 1, 0], [1, 2, 2], [2, 1, 1]];

function minSide(poly: readonly V2[]) {
  const p = profile(poly);
  return Math.min(...p.sides);
}

function stretch(poly: readonly V2[], k: number, ang: number): V2[] {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  return poly.map(([x, y]) => {
    const u = x * c + y * s;
    const v = -x * s + y * c;
    return [(u * k) * c - v * s, (u * k) * s + v * c] as V2;
  });
}

function build(rng: Rng, plan: Plan, index: number): Round | null {
  const solid = SOLIDS[rng.pick(plan.solids)]!;
  const base = rng.pick(NICE);
  const signs: V3 = [rng.pick([1, -1]), rng.pick([1, -1]), rng.pick([1, -1])];
  const n = unit([base[0] * signs[0] + rng.range(-1, 1) * plan.jitter, base[1] * signs[1] + rng.range(-1, 1) * plan.jitter, base[2] * signs[2] + rng.range(-1, 1) * plan.jitter]);
  const proj = solid.verts.map((p) => dot(n, p));
  const lo = Math.min(...proj);
  const hi = Math.max(...proj);
  // Centre cuts are the classic ones, so give them a fair chance.
  const t = rng.next() < 0.3 ? 0.5 : rng.range(0.18, 0.82);
  const d = Math.round((lo + (hi - lo) * t) * 1000) / 1000;
  const cut = section(solid.verts, n, d);
  if (cut.length < 3) return null;
  const truth = flatten(cut, n);
  if (minSide(truth) < 0.06) return null;
  // A camera that sees the cut clearly at a slant: never edge on, never quite face on.
  let view: View | null = null;
  for (let k = 0; k < 16 && !view; k++) {
    const v: View = { yaw: rng.range(-0.95, -0.35) * rng.pick([1, -1]) + rng.int(0, 3) * (Math.PI / 2), pitch: rng.range(0.3, 0.6) };
    const facing = Math.abs(dot(n, toCamera(v)));
    if (facing >= 0.4 && facing <= 0.88) view = v;
  }
  if (!view) return null;
  const screen = cut.map((p) => {
    const [x, y] = project(p, view);
    return [x, -y] as V2;
  });

  // Distractors: what it looks like on screen, the true shape stretched, a tidy regular version, other cuts.
  const cands: V2[][] = [];
  cands.push(screen);
  cands.push(stretch(truth, rng.pick([0.6, 1.55]), rng.range(0, Math.PI)));
  if (truth.length >= 3) cands.push(Array.from({ length: truth.length }, (_, i) => [Math.cos((i * 2 * Math.PI) / truth.length), Math.sin((i * 2 * Math.PI) / truth.length)] as V2));
  for (let k = 0; k < 14; k++) {
    const m = unit([rng.range(-1, 1), rng.range(-1, 1), rng.range(-1, 1)]);
    const pr = solid.verts.map((p) => dot(m, p));
    const l2 = Math.min(...pr);
    const h2 = Math.max(...pr);
    const c2 = section(solid.verts, m, l2 + (h2 - l2) * rng.range(0.2, 0.8));
    if (c2.length >= 3) cands.push(flatten(c2, m));
  }
  cands.push(stretch(truth, rng.pick([0.7, 1.35]), rng.range(0, Math.PI)));
  const picked: V2[][] = [];
  const sameCount = (p: V2[]) => p.length === truth.length;
  // Prefer look-alikes with the same number of corners, then the rest.
  for (const pass of [true, false])
    for (const c of cands) {
      if (picked.length >= 3) break;
      if (sameCount(c) !== pass) continue;
      if (minSide(c) < 0.06) continue;
      if (shapeDistance(c, truth) < 1.6) continue;
      if (picked.some((p) => shapeDistance(p, c) < 1.6)) continue;
      picked.push(c);
    }
  if (picked.length < 3) return null;
  if (!picked.some(sameCount)) return null;
  const all = rng.shuffle([truth, ...picked]);
  const correct = all.indexOf(truth);
  return {
    index,
    solid: solid.name,
    label: solid.name,
    verts: solid.verts,
    n,
    d,
    cut,
    view,
    options: all.map((p) => normalize2(p, rng.range(0, Math.PI * 2))),
    correct,
    ms: 20_000,
  };
}

export function createRounds(seed: string, difficulty: DifficultyId = "normal"): Round[] {
  const rng = createRng(`slice:${seed}:${difficulty}`);
  return PLANS[difficulty].map((plan, index) => {
    for (;;) {
      const r = build(rng, plan, index);
      if (r) return r;
    }
  });
}

export const speedCurve: SpeedCurve = { max: 150, windowMs: 20_000, fastestMs: 2000, power: 1.5 };

export interface Answer extends RoundOutcome {
  correct: boolean;
  picked: number | null;
  speed: number;
  multiplier: number;
}

export function scoreAnswer(r: Round, picked: number | null, ms: number, streak: number): Answer {
  const correct = picked === r.correct;
  if (!correct) return { correct, picked, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const speed = speedBonus(ms, speedCurve);
  const multiplier = comboMultiplier(streak);
  return { correct, picked, speed, multiplier, points: Math.round((100 + speed) * multiplier), quality: 0.5 + 0.5 * (speed / speedCurve.max) };
}

/** A plain name for a cut's true shape. */
export function shapeName(poly: readonly V2[]): string {
  const { sides, angles } = profile(poly);
  const n = poly.length;
  const eqS = (a: number, b: number) => Math.abs(a - b) < 0.02;
  const right = (a: number) => Math.abs(a - 90) < 3;
  const allEq = sides.every((s) => eqS(s, sides[0]!));
  if (n === 3) {
    if (allEq) return "an equilateral triangle";
    if (angles.some(right)) return "a right triangle";
    if (eqS(sides[0]!, sides[1]!) || eqS(sides[1]!, sides[2]!) || eqS(sides[0]!, sides[2]!)) return "an isosceles triangle";
    return "a triangle";
  }
  if (n === 4) {
    const allRight = angles.every(right);
    if (allRight) return allEq ? "a square" : "a rectangle";
    if (allEq) return "a rhombus";
    const par = (i: number) => Math.abs(angles[i]! + angles[(i + 1) % 4]! - 180) < 3;
    if (par(0) && par(1)) return "a parallelogram";
    if (par(0) || par(1)) return "a trapezoid";
    return "a four-sided shape";
  }
  const names: Record<number, string> = { 5: "pentagon", 6: "hexagon", 7: "heptagon", 8: "octagon" };
  const nm = names[n] ?? `${n}-sided shape`;
  return allEq && angles.every((a) => Math.abs(a - angles[0]!) < 3) ? `a regular ${nm}` : `a ${nm}`;
}
