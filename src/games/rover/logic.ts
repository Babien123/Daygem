import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";
import type { DifficultyId, RoundOutcome } from "@/platform/types";

/**
 * Rover: a little rover sits on a grid, facing one way. It follows a short list of orders that are
 * all relative to where it is facing (forward, turn left, turn right, about turn). Tap where it ends
 * up. Later rounds run it backwards: here is where it stopped, so where did it start? Every route is
 * checked so that mixing up left and right lands somewhere else.
 */

export type Dir = 0 | 1 | 2 | 3; // north, east, south, west
export type Move = { kind: "F"; n: number } | { kind: "L" } | { kind: "R" } | { kind: "U" };
export type Kind = "end" | "start";
export interface Round {
  index: number;
  kind: Kind;
  size: number;
  start: [number, number];
  startDir: Dir;
  end: [number, number];
  endDir: Dir;
  moves: Move[];
  /** Every cell visited, in order (for the replay). */
  path: [number, number][];
  /** Where the rover is shown: the start for "end" rounds, the end for "start" rounds. */
  shown: [number, number];
  shownDir: Dir;
  /** The cell to tap. */
  answer: [number, number];
  ms: number;
}

export const ROUNDS = 8;
type Plan = { kind: Kind; size: number; turns: number; uturn: boolean };
const P = (kind: Kind, size: number, turns: number, uturn = false): Plan => ({ kind, size, turns, uturn });
export const PLANS: Record<DifficultyId, Plan[]> = {
  easy: [P("end", 5, 1), P("end", 5, 2), P("end", 5, 2), P("end", 5, 2, true), P("end", 6, 3), P("end", 6, 3), P("start", 5, 1), P("start", 5, 2)],
  normal: [P("end", 5, 2), P("end", 6, 3), P("end", 6, 3, true), P("end", 6, 4), P("end", 6, 4, true), P("start", 6, 2), P("start", 6, 3), P("start", 6, 3, true)],
  hard: [P("end", 6, 3), P("end", 7, 4, true), P("end", 7, 5), P("end", 7, 5, true), P("start", 6, 3), P("start", 7, 4), P("start", 7, 4, true), P("start", 7, 5, true)],
};

export const STEP: readonly [number, number][] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export const turnL = (d: Dir) => ((d + 3) % 4) as Dir;
export const turnR = (d: Dir) => ((d + 1) % 4) as Dir;

/** Runs the orders; null when the rover would leave the grid. */
export function run(size: number, start: [number, number], dir: Dir, moves: readonly Move[], swapLR = false) {
  let [x, y] = start;
  let d = dir;
  const path: [number, number][] = [[x, y]];
  for (const m of moves) {
    if (m.kind === "L") d = swapLR ? turnR(d) : turnL(d);
    else if (m.kind === "R") d = swapLR ? turnL(d) : turnR(d);
    else if (m.kind === "U") d = ((d + 2) % 4) as Dir;
    else
      for (let i = 0; i < m.n; i++) {
        x += STEP[d]![0];
        y += STEP[d]![1];
        if (x < 0 || y < 0 || x >= size || y >= size) return null;
        path.push([x, y]);
      }
  }
  return { end: [x, y] as [number, number], dir: d, path };
}

/** Driving time: a square, a turn. */
export const SQUARE_MS = 190;
export const TURN_MS = 230;

/** The whole drive on a clock, for the replay: where it is and which way it faces at each moment, and when each order is given. */
export function drive(r: Pick<Round, "start" | "startDir" | "moves">, wait = 0) {
  let [x, y] = r.start;
  let deg = r.startDir * 90;
  let t = wait;
  const spots = [{ x, y, t: 0 }, { x, y, t }];
  const turns = [{ deg, t: 0 }, { deg, t }];
  const orders: number[] = [];
  for (const m of r.moves) {
    orders.push(t);
    if (m.kind === "F") {
      const step = STEP[(((deg / 90) % 4) + 4) % 4]!;
      x += step[0] * m.n;
      y += step[1] * m.n;
      t += m.n * SQUARE_MS;
    } else {
      // From the pose it had to the new one, the way the order says it turns.
      deg += m.kind === "L" ? -90 : m.kind === "R" ? 90 : 180;
      t += TURN_MS;
    }
    spots.push({ x, y, t });
    turns.push({ deg, t });
  }
  return { total: t, spots, turns, orders };
}

function build(rng: Rng, plan: Plan, index: number): Round | null {
  const { size } = plan;
  const start: [number, number] = [rng.int(0, size - 1), rng.int(0, size - 1)];
  const startDir = rng.int(0, 3) as Dir;
  const moves: Move[] = [];
  const turnKinds: Move["kind"][] = [];
  for (let t = 0; t < plan.turns; t++) turnKinds.push(rng.pick(["L", "R"] as const));
  if (plan.uturn) turnKinds[rng.int(0, turnKinds.length - 1)] = "U";
  // Forward, turn, forward, turn, ... forward.
  if (rng.next() < 0.3) moves.push({ kind: turnKinds.shift() as "L" | "R" | "U" });
  moves.push({ kind: "F", n: rng.int(1, 3) });
  for (const t of turnKinds) {
    moves.push({ kind: t } as Move);
    moves.push({ kind: "F", n: rng.int(1, size >= 6 ? 4 : 3) });
  }
  const res = run(size, start, startDir, moves);
  if (!res) return null;
  const [ex, ey] = res.end;
  if (Math.abs(ex - start[0]) + Math.abs(ey - start[1]) < 2) return null;
  // Mixing up left and right must matter (and not just fall off the board).
  if (moves.some((m) => m.kind === "L" || m.kind === "R")) {
    const swapped = run(size + 20, [start[0] + 10, start[1] + 10], startDir, moves, true)!;
    if (swapped.end[0] - 10 === ex && swapped.end[1] - 10 === ey) return null;
  }
  const isStart = plan.kind === "start";
  const steps = moves.length;
  return {
    index,
    kind: plan.kind,
    size,
    start,
    startDir,
    end: res.end,
    endDir: res.dir,
    moves,
    path: res.path,
    shown: isStart ? res.end : start,
    shownDir: isStart ? res.dir : startDir,
    answer: isStart ? start : res.end,
    ms: Math.round((isStart ? 14_000 : 9_000) + steps * 2_200),
  };
}

export function createRounds(seed: string, difficulty: DifficultyId = "normal"): Round[] {
  const rng = createRng(`rover:${seed}:${difficulty}`);
  return PLANS[difficulty].map((plan, index) => {
    for (;;) {
      const r = build(rng, plan, index);
      if (r) return r;
    }
  });
}

export const speedCurve = (ms: number): SpeedCurve => ({ max: 120, windowMs: ms, fastestMs: 1500, power: 1.4 });

export interface Answer extends RoundOutcome {
  correct: boolean;
  tapped: [number, number] | null;
  off: number;
  speed: number;
  multiplier: number;
}

/** Exact: 100 plus up to 120 for speed, times the combo. One square off: 30. */
export function scoreAnswer(r: Round, tapped: [number, number] | null, ms: number, streak: number): Answer {
  if (!tapped) return { correct: false, tapped, off: 99, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const off = Math.abs(tapped[0] - r.answer[0]) + Math.abs(tapped[1] - r.answer[1]);
  if (off > 0) return { correct: false, tapped, off, speed: 0, multiplier: 1, points: off === 1 ? 30 : 0, quality: off === 1 ? 0.2 : 0 };
  const c = speedCurve(r.ms);
  const speed = speedBonus(ms, c);
  const multiplier = comboMultiplier(streak);
  return { correct: true, tapped, off, speed, multiplier, points: Math.round((100 + speed) * multiplier), quality: 0.5 + 0.5 * (speed / c.max) };
}
