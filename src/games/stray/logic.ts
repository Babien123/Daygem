import { comboMultiplier, speedBonus } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";

/*
 * Stray: a shoal of little darts all swimming the same way. One of them isn't:
 * it swims against the flow, across it, too fast, too slow, or just a bit off course.
 * Spot it and tap it. Twelve shoals, each bigger, with a subtler stray.
 *
 * Fair on dim phones: every dart is ~30 px long on a 390 px phone, the shoal's own wobble
 * stays within 10 degrees and 10% speed, and the stray's difference is always well beyond
 * that (40 degrees or more, or double / a third of the speed).
 */

export const ROUNDS = 12;
export const ROUND_MS = 9_000;
export const SIZE = 100;

export type Flow = "drift" | "swirl";
export type StrayKind = "against" | "across" | "fast" | "slow" | "angle";

export interface Agent {
  x: number;
  y: number;
  /** wobble phase */
  ph: number;
  /** personal speed factor, 0.9..1.1 */
  sp: number;
}

export interface Round {
  flow: Flow;
  kind: StrayKind;
  /** drift heading, radians (drift flows) */
  heading: number;
  /** units per second */
  speed: number;
  /** +1 counter-clockwise, -1 clockwise (swirl flows) */
  spin: number;
  /** angle offset for "angle" / "across", radians, signed */
  offset: number;
  agents: Agent[];
  stray: number;
}

const PLAN: [Flow, StrayKind][] = [
  ["drift", "against"],
  ["drift", "across"],
  ["drift", "fast"],
  ["swirl", "against"],
  ["drift", "across"],
  ["drift", "slow"],
  ["swirl", "fast"],
  ["drift", "angle"],
  ["swirl", "slow"],
  ["drift", "angle"],
  ["swirl", "against"],
  ["drift", "angle"],
];

export const countFor = (i: number) => Math.min(34, 12 + i * 2);

export function roundAt(seed: string, i: number): Round {
  const rng = createRng(`stray:${seed}:${i}`);
  const [flow, kind] = PLAN[Math.min(i, PLAN.length - 1)]!;
  const n = countFor(i);
  const agents: Agent[] = [];
  for (let k = 0; k < n; k++) {
    let x = 0;
    let y = 0;
    for (let t = 0; t < 40; t++) {
      x = rng.range(6, SIZE - 6);
      y = rng.range(6, SIZE - 6);
      if (flow === "swirl" && Math.hypot(x - 50, y - 50) < 10) continue;
      if (flow === "swirl" && Math.hypot(x - 50, y - 50) > 46) continue;
      if (agents.every((a) => Math.hypot(a.x - x, a.y - y) > 7)) break;
    }
    agents.push({ x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, ph: Math.round(rng.range(0, 6.28) * 100) / 100, sp: Math.round(rng.range(0.9, 1.1) * 100) / 100 });
  }
  const angle = i < 9 ? 50 : 40;
  return {
    flow,
    kind,
    heading: Math.round(rng.range(0, Math.PI * 2) * 100) / 100,
    speed: Math.round(rng.range(9, 12) + i * 0.2),
    spin: rng.next() < 0.5 ? 1 : -1,
    offset: ((kind === "across" ? 90 : angle) * Math.PI) / 180 * (rng.next() < 0.5 ? 1 : -1),
    agents,
    stray: rng.int(0, n - 1),
  };
}

export function createRounds(seed: string): Round[] {
  return Array.from({ length: ROUNDS }, (_, i) => roundAt(seed, i));
}

/** Wobble: up to 10 degrees of heading. */
export const wobble = (t: number, ph: number) => Math.sin(t * 1.4 + ph) * ((10 * Math.PI) / 180);

/**
 * One step of motion for an agent. Returns its new position and heading (radians).
 * `t` is seconds since the round began, `dt` the step, in seconds.
 */
export function step(r: Round, a: Agent, stray: boolean, t: number, dt: number): { x: number; y: number; dir: number } {
  const speedK = stray && r.kind === "fast" ? 2.1 : stray && r.kind === "slow" ? 0.32 : 1;
  const v = r.speed * a.sp * speedK;
  if (r.flow === "swirl") {
    const dx = a.x - 50;
    const dy = a.y - 50;
    const rad = Math.max(8, Math.hypot(dx, dy));
    const spin = stray && r.kind === "against" ? -r.spin : r.spin;
    const phi = Math.atan2(dy, dx) + (spin * v * dt) / rad;
    const x = 50 + Math.cos(phi) * rad;
    const y = 50 + Math.sin(phi) * rad;
    return { x, y, dir: phi + (spin * Math.PI) / 2 + wobble(t, a.ph) * 0.5 };
  }
  let dir = r.heading + wobble(t, a.ph);
  if (stray && r.kind === "against") dir += Math.PI;
  if (stray && (r.kind === "across" || r.kind === "angle")) dir += r.offset;
  let x = a.x + Math.cos(dir) * v * dt;
  let y = a.y + Math.sin(dir) * v * dt;
  // Wrap around, with a margin so darts leave fully before they come back.
  const M = 5;
  if (x < -M) x += SIZE + 2 * M;
  if (x > SIZE + M) x -= SIZE + 2 * M;
  if (y < -M) y += SIZE + 2 * M;
  if (y > SIZE + M) y -= SIZE + 2 * M;
  return { x, y, dir };
}

/** The agent a tap picks: the stray wins if it is close enough, else the nearest dart. */
export function pick(points: { x: number; y: number }[], stray: number, x: number, y: number, reach = 9): number | null {
  const s = points[stray]!;
  if (Math.hypot(s.x - x, s.y - y) <= reach) return stray;
  let best: number | null = null;
  let bd = reach * 0.8;
  points.forEach((p, i) => {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bd) {
      bd = d;
      best = i;
    }
  });
  return best;
}

export const SPEED = { max: 150, windowMs: 8000, fastestMs: 800, power: 1.3 };

export interface Answer {
  right: boolean;
  points: number;
  speed: number;
  mult: number;
  quality: number;
}

export function scoreAnswer(right: boolean, ms: number, streak: number): Answer {
  if (!right) return { right, points: 0, speed: 0, mult: 1, quality: 0 };
  const speed = speedBonus(ms, SPEED);
  const mult = comboMultiplier(streak);
  return { right, points: Math.round((100 + speed) * mult), speed, mult, quality: Math.min(1, 0.5 + speed / 300) };
}

export const KIND_TEXT: Record<StrayKind, string> = {
  against: "swam against the flow",
  across: "swam across the flow",
  fast: "swam too fast",
  slow: "swam too slow",
  angle: "was off course",
};
