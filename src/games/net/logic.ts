import {
  AXES, compose, eq, EAST, FLOOR_DIRS, IDENTITY, invert, neg, apply, type Rot, rollRot, ROTATIONS, SOUTH, turnCw, UP, type Vec, vkey,
} from "@/games/kit/spatial-cube";
import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Net: a cube shows three faces. Which of four flat nets folds up into it?
 *
 * The folding is modelled, not drawn by hand. The viewer looks down on the printed side of a net;
 * the cube sits just under it and rolls from square to square, so whichever face is on top touches
 * the square it is under (the printed side ends up outside, as when you fold a real one). Every
 * glyph is carried as two vectors on its face, so turns and positions are exact.
 * A wrong net is only offered if no way of turning its folded cube shows the same three faces.
 */

export const ROUNDS = 8;
export const ROUND_MS = 25_000;

export type Cell = readonly [number, number];
/** A glyph on a net square: symbol id and quarter turns clockwise (as seen on the flat net). */
export interface Square {
  x: number;
  y: number;
  sym: number;
  turn: number;
}
export type Net = Square[];
/** A glyph on a cube face, in the cube's own frame: its normal and the glyph's right (u) and down (v). */
export interface Face {
  sym: number;
  u: Vec;
  v: Vec;
}
/** Folded cube: faces keyed by their body normal. */
export type Cube = Map<string, Face>;
export interface Shown {
  /** World normal of a visible face: up, south (front left) or east (front right). */
  n: Vec;
  sym: number;
  u: Vec;
  v: Vec;
}

/** Symbols 0..5: colours with a mark that looks the same any way round. 6..11: letters that don't. */
export const COLOURS = 6;
export const LETTERS = ["F", "R", "G", "J", "L", "P"] as const;
export const oriented = (sym: number) => sym >= COLOURS;

const key = (c: Cell) => `${c[0]},${c[1]}`;
const STEP: Record<string, Cell> = { [vkey(EAST)]: [1, 0], [vkey(SOUTH)]: [0, 1], "-1,0,0": [-1, 0], "0,-1,0": [0, -1] };

/** All fixed hexominoes (every turn and flip, normalised to the origin). */
function hexominoes(): Cell[][] {
  let level = new Map<string, Cell[]>([["0,0", [[0, 0]]]]);
  for (let size = 1; size < 6; size++) {
    const next = new Map<string, Cell[]>();
    for (const shape of level.values()) {
      const have = new Set(shape.map(key));
      for (const [x, y] of shape)
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const c: Cell = [x + dx, y + dy];
          if (have.has(key(c))) continue;
          const grown = normalise([...shape, c]);
          next.set(grown.map(key).join(" "), grown);
        }
    }
    level = next;
  }
  return [...level.values()];
}

function normalise(cells: Cell[]): Cell[] {
  const mx = Math.min(...cells.map((c) => c[0]));
  const my = Math.min(...cells.map((c) => c[1]));
  return cells.map(([x, y]) => [x - mx, y - my] as Cell).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
}

/**
 * Roll the cube over a shape, calling `visit` with the cube's rotation under each square.
 * `start` is the rotation under the first square.
 */
function roll(shape: readonly Cell[], start: Rot, visit: (cell: Cell, r: Rot, i: number) => void) {
  const index = new Map(shape.map((c, i) => [key(c), i]));
  const seen = new Set<number>();
  const go = (i: number, r: Rot) => {
    seen.add(i);
    visit(shape[i]!, r, i);
    for (const dir of FLOOR_DIRS) {
      const [dx, dy] = STEP[vkey(dir)]!;
      const j = index.get(key([shape[i]![0] + dx, shape[i]![1] + dy]));
      if (j === undefined || seen.has(j)) continue;
      // Under the net, rolling toward `dir` brings the face on that side up to the top.
      go(j, compose(rollRot(neg(dir)), r));
    }
  };
  go(0, start);
}

/** Which body face is on top under each square. */
export function foldFaces(shape: readonly Cell[]): string[] {
  const out: string[] = [];
  roll(shape, IDENTITY, (_, r, i) => (out[i] = vkey(apply(invert(r), UP))));
  return out;
}

export const isNet = (shape: readonly Cell[]) => new Set(foldFaces(shape)).size === 6;

let NETS: Cell[][] | null = null;
/** Every fixed cube net (the 11 nets in all their turns and flips). */
export function allNets(): Cell[][] {
  return (NETS ??= hexominoes().filter(isNet));
}

const quarter = (r: number): [Vec, Vec] => {
  let u: Vec = EAST;
  let v: Vec = SOUTH;
  for (let k = 0; k < r; k++) {
    u = turnCw(u);
    v = turnCw(v);
  }
  return [u, v];
};

/** Fold a printed net into a cube. */
export function fold(net: Net): Cube {
  const cube: Cube = new Map();
  const shape = net.map((q) => [q.x, q.y] as Cell);
  roll(shape, IDENTITY, (_, r, i) => {
    const q = net[i]!;
    const back = invert(r);
    const [U, V] = quarter(q.turn);
    cube.set(vkey(apply(back, UP)), { sym: q.sym, u: apply(back, U), v: apply(back, V) });
  });
  return cube;
}

/** Print a cube onto a net shape (the reverse of folding), starting with the cube turned `start`. */
export function paint(cube: Cube, shape: readonly Cell[], start: Rot): Net {
  const net: Net = [];
  roll(shape, start, ([x, y], r) => {
    const back = invert(r);
    const f = cube.get(vkey(apply(back, UP)))!;
    const U = apply(r, f.u);
    const turn = [0, 1, 2, 3].find((t) => eq(quarter(t)[0], U)) ?? 0;
    net.push({ x, y, sym: f.sym, turn });
  });
  return net.sort((a, b) => a.y - b.y || a.x - b.x);
}

export const VISIBLE: readonly Vec[] = [UP, SOUTH, EAST];

/** The three faces you see with the cube turned `d`. */
export function view(cube: Cube, d: Rot): Shown[] {
  const back = invert(d);
  return VISIBLE.map((n) => {
    const f = cube.get(vkey(apply(back, n)))!;
    return { n, sym: f.sym, u: apply(d, f.u), v: apply(d, f.v) };
  });
}

const sameFace = (a: Shown, b: Shown) => a.sym === b.sym && (!oriented(a.sym) || (eq(a.u, b.u) && eq(a.v, b.v)));
/** Can this cube be turned to show exactly these three faces? */
export function canShow(cube: Cube, shown: readonly Shown[]): boolean {
  return ROTATIONS.some((d) => view(cube, d).every((f, i) => sameFace(f, shown[i]!)));
}

/** How the cube this net folds into has to stand to show these three faces. */
export function pose(net: Net, shown: readonly Shown[]): Rot {
  const cube = fold(net);
  return ROTATIONS.find((d) => view(cube, d).every((f, i) => sameFace(f, shown[i]!))) ?? IDENTITY;
}

export interface Round {
  index: number;
  letters: boolean;
  shown: Shown[];
  options: Net[];
  correct: number;
}

const netKey = (n: Net) => n.map((q) => `${q.x},${q.y},${q.sym},${oriented(q.sym) ? q.turn : 0}`).join(" ");

function mutate(cube: Cube, d: Rot, letters: boolean, rng: Rng): Cube {
  const out: Cube = new Map([...cube].map(([k, f]) => [k, { ...f }]));
  const back = invert(d);
  const vis = VISIBLE.map((n) => vkey(apply(back, n)));
  const all = AXES.map(vkey);
  const kind = rng.pick(letters ? ["turn", "turn", "swap", "opposite"] : ["swap", "opposite"]);
  const a = rng.pick(vis);
  const fa = out.get(a)!;
  if (kind === "turn") {
    const k = rng.int(1, 3);
    let { u, v } = fa;
    for (let i = 0; i < k; i++) [u, v] = [v, neg(u)];
    out.set(a, { ...fa, u, v });
    return out;
  }
  const b = kind === "opposite" ? vkey(neg(AXES.find((x) => vkey(x) === a)!)) : rng.pick(all.filter((x) => x !== a));
  const fb = out.get(b)!;
  out.set(a, { ...fa, sym: fb.sym });
  out.set(b, { ...fb, sym: fa.sym });
  return out;
}

export function createRounds(seed: string): Round[] {
  const rng = createRng(`net:${seed}`);
  const nets = allNets();
  return Array.from({ length: ROUNDS }, (_, index) => {
    const letters = index >= 3;
    const mixedShapes = index >= 6;
    for (;;) {
      const shape = rng.pick(nets);
      const syms = rng.shuffle(Array.from({ length: 6 }, (_, k) => (letters ? COLOURS + k : k)));
      const source: Net = shape.map(([x, y], i) => ({ x, y, sym: syms[i]!, turn: letters ? rng.int(0, 3) : 0 }));
      const cube = fold(source);
      const d = rng.pick(ROTATIONS);
      const shown = view(cube, d);
      const correctNet = paint(cube, shape, rng.pick(ROTATIONS));
      const seen = new Set([netKey(correctNet)]);
      const wrong: Net[] = [];
      for (let tries = 0; tries < 60 && wrong.length < 3; tries++) {
        const bad = mutate(cube, d, letters, rng);
        if (canShow(bad, shown)) continue;
        const net = paint(bad, mixedShapes ? rng.pick(nets) : shape, rng.pick(ROTATIONS));
        const k = netKey(net);
        if (seen.has(k) || canShow(fold(net), shown)) continue;
        seen.add(k);
        wrong.push(net);
      }
      if (wrong.length < 3) continue;
      const options = rng.shuffle([correctNet, ...wrong]);
      return { index, letters, shown, options, correct: options.indexOf(correctNet) };
    }
  });
}

export const SPEED: SpeedCurve = { max: 150, windowMs: ROUND_MS, fastestMs: 3000, power: 1.6 };

export interface Answer extends RoundOutcome {
  correct: boolean;
  picked: number | null;
  speed: number;
  multiplier: number;
}

export function scoreAnswer(r: Round, picked: number | null, ms: number, streak: number): Answer {
  const correct = picked === r.correct;
  if (!correct) return { correct, picked, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const speed = speedBonus(ms, SPEED);
  const multiplier = comboMultiplier(streak);
  return { correct, picked, speed, multiplier, points: Math.round((100 + speed) * multiplier), quality: 0.5 + 0.5 * (speed / SPEED.max) };
}

/** For a net that folds into the shown cube: which of its squares are the three faces in view (in VISIBLE order). */
export function visibleSquares(net: Net, shown: readonly Shown[]): number[] {
  const cube = fold(net);
  const d = ROTATIONS.find((r) => view(cube, r).every((f, i) => sameFace(f, shown[i]!)));
  if (!d) return [];
  const faces = foldFaces(net.map((q) => [q.x, q.y] as Cell));
  const back = invert(d);
  return VISIBLE.map((n) => faces.indexOf(vkey(apply(back, n))));
}
