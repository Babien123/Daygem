import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";
import type { DifficultyId, RoundOutcome } from "@/platform/types";

/**
 * Gears: a motor turns one gear. Follow the train of meshing gears and belts to the gold one:
 * which way does it turn? Meshing gears turn opposite ways, an open belt keeps the direction and a
 * crossed belt flips it. A loop with an odd number of meshes jams the whole train, and a gear that
 * doesn't quite touch stays still. Later rounds also ask: faster or slower than the motor? (A gear's
 * speed only depends on its own teeth against the motor's, whatever idlers sit between.)
 */

export const W = 200;
export const H = 140;
/** Pitch radius per tooth; tips stick out TIP beyond it. */
export const MODULE = 2.2;
export const TIP = 2.0;
export const PULLEY = 5.6;
export const ROUNDS = 10;

export interface Gear {
  x: number;
  y: number;
  teeth: number;
  r: number;
  /** A belt pulley sits on top of this gear. */
  pulley: boolean;
}
export type LinkKind = "mesh" | "belt" | "cross";
export interface Link {
  a: number;
  b: number;
  kind: LinkKind;
}
export type Kind = "dir" | "jam" | "still" | "speed";
export type Option = "cw" | "ccw" | "jam" | "still" | "cw-fast" | "cw-slow" | "ccw-fast" | "ccw-slow";
export const DIR_OPTIONS: readonly Option[] = ["cw", "ccw", "jam", "still"];
export const SPEED_OPTIONS: readonly Option[] = ["cw-fast", "cw-slow", "ccw-fast", "ccw-slow"];

export interface Round {
  index: number;
  kind: Kind;
  gears: Gear[];
  links: Link[];
  driver: number;
  target: number;
  /** +1 clockwise, -1 counter-clockwise. */
  driverDir: 1 | -1;
  /** Per gear: +1 / -1 turning (0 still), and its speed relative to the motor (1 = same). */
  dirs: number[];
  speeds: number[];
  /** Starting angle per gear in degrees, so meshing teeth interlock. */
  phases: number[];
  jammed: boolean;
  options: readonly Option[];
  correct: number;
  ms: number;
}

interface Plan {
  kind: Kind;
  n: number;
  belts: number;
}

const P = (kind: Kind, n: number, belts = 0): Plan => ({ kind, n, belts });
export const PLANS: Record<DifficultyId, { fixed: Plan[]; mixed: Plan[] }> = {
  easy: {
    fixed: [P("dir", 3), P("dir", 4)],
    mixed: [P("dir", 4, 1), P("dir", 5), P("jam", 4), P("still", 4), P("dir", 5, 1), P("speed", 3), P("dir", 5), P("speed", 4)],
  },
  normal: {
    fixed: [P("dir", 4), P("dir", 5)],
    mixed: [P("dir", 5, 1), P("jam", 5), P("dir", 6, 1), P("still", 5), P("speed", 4), P("dir", 7, 2), P("speed", 5), P("jam", 6, 1)],
  },
  hard: {
    fixed: [P("dir", 6), P("dir", 6, 1)],
    mixed: [P("jam", 7), P("dir", 8, 2), P("still", 7, 1), P("speed", 6), P("dir", 9, 2), P("jam", 8, 1), P("speed", 7), P("dir", 9, 1)],
  },
};

export const radiusOf = (teeth: number) => (teeth * MODULE) / 2;
const SIZES = [8, 10, 12, 14, 16, 18, 20, 24];
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
const CLEAR = 5;

function fits(g: Gear, gears: Gear[], skip: number[]): boolean {
  const m = g.r + TIP + 2;
  if (g.x < m || g.x > W - m || g.y < m || g.y > H - m) return false;
  return gears.every((o, i) => skip.includes(i) || dist(o, g) >= o.r + g.r + 2 * TIP + CLEAR);
}

function segClear(a: Gear, b: Gear, gears: Gear[], skip: number[]): boolean {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const L2 = dx * dx + dy * dy;
  return gears.every((o, i) => {
    if (skip.includes(i)) return true;
    const t = Math.max(0, Math.min(1, ((o.x - a.x) * dx + (o.y - a.y) * dy) / L2));
    return Math.hypot(a.x + dx * t - o.x, a.y + dy * t - o.y) >= o.r + TIP + PULLEY + 2;
  });
}

/** Directions and speeds from the driver; jammed when a loop disagrees. */
export function solve(gears: Gear[], links: Link[], driver: number, driverDir: 1 | -1) {
  const dirs = gears.map(() => 0);
  const speeds = gears.map(() => 0);
  dirs[driver] = driverDir;
  speeds[driver] = 1;
  const queue = [driver];
  let jammed = false;
  while (queue.length) {
    const i = queue.shift()!;
    for (const l of links) {
      if (l.a !== i && l.b !== i) continue;
      const j = l.a === i ? l.b : l.a;
      const d = l.kind === "belt" ? dirs[i]! : -dirs[i]!;
      const sp = l.kind === "mesh" ? (speeds[i]! * gears[i]!.teeth) / gears[j]!.teeth : speeds[i]!;
      if (dirs[j] === 0) {
        dirs[j] = d;
        speeds[j] = sp;
        queue.push(j);
      } else if (dirs[j] !== d || Math.abs(speeds[j]! - sp) > 1e-6) jammed = true;
    }
  }
  return { dirs, speeds, jammed };
}

function depths(n: number, links: Link[], from: number) {
  const d = Array.from({ length: n }, () => -1);
  d[from] = 0;
  const q = [from];
  while (q.length) {
    const i = q.shift()!;
    for (const l of links) {
      const j = l.a === i ? l.b : l.b === i ? l.a : -1;
      if (j >= 0 && d[j] === -1) {
        d[j] = d[i]! + 1;
        q.push(j);
      }
    }
  }
  return d;
}

/** Grows a connected train of n gears; null when it painted itself into a corner. */
function grow(rng: Rng, plan: Plan): { gears: Gear[]; links: Link[] } | null {
  const t0 = rng.pick(SIZES.slice(1, 6));
  const r0 = radiusOf(t0);
  const gears: Gear[] = [{ x: rng.range(r0 + 8, 70), y: rng.range(r0 + 8, H - r0 - 8), teeth: t0, r: r0, pulley: false }];
  const links: Link[] = [];
  let belts = plan.belts;
  let fails = 0;
  while (gears.length < plan.n) {
    if (++fails > 400) return null;
    const pi = gears.length - 1 - Math.min(gears.length - 1, Math.floor(rng.next() ** 2 * 3));
    const p = gears[pi]!;
    const teeth = rng.pick(SIZES);
    const r = radiusOf(teeth);
    const ang = rng.range(-Math.PI, Math.PI);
    // Belts after the first gear, between pulleys on two gears.
    const wantBelt = belts > 0 && gears.length >= 2 && !p.pulley && rng.next() < 0.5;
    if (wantBelt) {
      if (r < PULLEY + 3) continue;
      const d = rng.range(58, 88);
      const g: Gear = { x: p.x + Math.cos(ang) * d, y: p.y + Math.sin(ang) * d, teeth, r, pulley: true };
      if (!fits(g, gears, []) || !segClear(p, g, gears, [pi])) continue;
      if (p.r < PULLEY + 3) continue;
      gears[pi] = { ...p, pulley: true };
      gears.push(g);
      links.push({ a: pi, b: gears.length - 1, kind: rng.next() < 0.5 ? "belt" : "cross" });
      belts--;
      continue;
    }
    const d = p.r + r;
    const g: Gear = { x: p.x + Math.cos(ang) * d, y: p.y + Math.sin(ang) * d, teeth, r, pulley: false };
    if (!fits(g, gears, [pi])) continue;
    // Belts must not run through the new gear.
    if (links.some((l) => l.kind !== "mesh" && !segClear(gears[l.a]!, gears[l.b]!, [g], []))) continue;
    gears.push(g);
    links.push({ a: pi, b: gears.length - 1, kind: "mesh" });
  }
  return { gears, links };
}

/** Puts a gear meshing with both a and b (closing a loop). */
function closeLoop(rng: Rng, gears: Gear[], links: Link[], a: number, b: number): Gear | null {
  const A = gears[a]!;
  const B = gears[b]!;
  for (const teeth of rng.shuffle(SIZES)) {
    const r = radiusOf(teeth);
    const ra = A.r + r;
    const rb = B.r + r;
    const d = dist(A, B);
    if (d >= ra + rb || d <= Math.abs(ra - rb) || d < 1) continue;
    const x = (d * d + ra * ra - rb * rb) / (2 * d);
    const h = Math.sqrt(Math.max(0, ra * ra - x * x));
    const ux = (B.x - A.x) / d;
    const uy = (B.y - A.y) / d;
    for (const s of rng.shuffle([1, -1])) {
      const g: Gear = { x: A.x + ux * x - uy * h * s, y: A.y + uy * x + ux * h * s, teeth, r, pulley: false };
      if (!fits(g, gears, [a, b])) continue;
      if (links.some((l) => l.kind !== "mesh" && !segClear(gears[l.a]!, gears[l.b]!, [g], []))) continue;
      return g;
    }
  }
  return null;
}

/** Starting angles (degrees) so that meshing teeth interlock. */
function phasesFor(gears: Gear[], links: Link[], driver: number, rng: Rng): number[] {
  const ph = gears.map(() => NaN);
  ph[driver] = rng.range(0, 360);
  const q = [driver];
  while (q.length) {
    const i = q.shift()!;
    for (const l of links) {
      const j = l.a === i ? l.b : l.b === i ? l.a : -1;
      if (j < 0 || !Number.isNaN(ph[j]!)) continue;
      const A = gears[i]!;
      const B = gears[j]!;
      if (l.kind !== "mesh") ph[j] = rng.range(0, 360);
      else {
        const th = (Math.atan2(B.y - A.y, B.x - A.x) * 180) / Math.PI;
        const pa = 360 / A.teeth;
        const pb = 360 / B.teeth;
        const fa = (((th - ph[i]!) / pa) % 1 + 1) % 1;
        ph[j] = th + 180 - pb * (0.5 - fa);
      }
      q.push(j);
    }
  }
  return ph.map((p) => (Number.isNaN(p) ? rng.range(0, 360) : ((p % 360) + 360) % 360));
}

function build(rng: Rng, plan: Plan, index: number): Round | null {
  const grown = grow(rng, plan);
  if (!grown) return null;
  const { gears, links } = grown;
  const driver = 0;
  const driverDir: 1 | -1 = rng.next() < 0.5 ? 1 : -1;
  let target = -1;

  if (plan.kind === "jam" || (plan.kind === "dir" && plan.n >= 6 && rng.next() < 0.5)) {
    // jam: close a loop between gears turning opposite ways (odd loop). dir: a harmless even loop.
    const { dirs } = solve(gears, links, driver, driverDir);
    const pairs: [number, number][] = [];
    for (let a = 0; a < gears.length; a++)
      for (let b = a + 1; b < gears.length; b++) {
        if (links.some((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a))) continue;
        if ((dirs[a] !== dirs[b]) === (plan.kind === "jam")) pairs.push([a, b]);
      }
    let ok = false;
    for (const [a, b] of rng.shuffle(pairs)) {
      const g = closeLoop(rng, gears, links, a, b);
      if (!g) continue;
      gears.push(g);
      links.push({ a, b: gears.length - 1, kind: "mesh" }, { a: b, b: gears.length - 1, kind: "mesh" });
      ok = true;
      break;
    }
    if (!ok && plan.kind === "jam") return null;
  }

  if (plan.kind === "still") {
    // A gear that almost touches one of the train, with a clear gap.
    let placed = false;
    for (let tries = 0; tries < 80 && !placed; tries++) {
      const pi = rng.int(Math.min(1, gears.length - 1), gears.length - 1);
      const p = gears[pi]!;
      const teeth = rng.pick(SIZES.slice(1));
      const r = radiusOf(teeth);
      const ang = rng.range(-Math.PI, Math.PI);
      const d = p.r + r + 2 * TIP + 8;
      const g: Gear = { x: p.x + Math.cos(ang) * d, y: p.y + Math.sin(ang) * d, teeth, r, pulley: false };
      if (!fits(g, gears, [])) continue;
      if (links.some((l) => l.kind !== "mesh" && !segClear(gears[l.a]!, gears[l.b]!, [g], []))) continue;
      gears.push(g);
      target = gears.length - 1;
      placed = true;
    }
    if (!placed) return null;
  }

  const { dirs, speeds, jammed } = solve(gears, links, driver, driverDir);
  if (jammed !== (plan.kind === "jam")) return null;
  if (target < 0) {
    const d = depths(gears.length, links, driver);
    const far = Math.max(...d);
    if (far < Math.min(2, plan.n - 1)) return null;
    const cands = d.map((x, i) => (x >= far - (plan.n >= 6 ? 1 : 0) && x >= 1 ? i : -1)).filter((i) => i >= 0);
    target = rng.pick(cands);
  }
  if (plan.kind === "speed") {
    const ratio = speeds[target]!;
    if (links.some((l) => l.kind !== "mesh")) return null;
    if (ratio < 1.45 && ratio > 1 / 1.45) return null;
    // Deep trains drift toward "faster"; even it out.
    if (ratio > 1 && rng.next() < 0.35) return null;
  }
  const opts = plan.kind === "speed" ? SPEED_OPTIONS : DIR_OPTIONS;
  let answer: Option;
  if (plan.kind === "jam") answer = "jam";
  else if (plan.kind === "still") answer = "still";
  else {
    const dir = dirs[target]! > 0 ? "cw" : "ccw";
    answer = plan.kind === "speed" ? (`${dir}-${speeds[target]! > 1 ? "fast" : "slow"}` as Option) : dir;
  }
  const finalDirs = jammed ? gears.map(() => 0) : dirs;
  return {
    index,
    kind: plan.kind,
    gears: gears.map((g) => ({ ...g, x: Math.round(g.x * 100) / 100, y: Math.round(g.y * 100) / 100 })),
    links,
    driver,
    target,
    driverDir,
    dirs: finalDirs,
    speeds: speeds.map((s, i) => (finalDirs[i] === 0 ? 0 : s)),
    phases: phasesFor(gears, links, driver, rng),
    jammed,
    options: opts,
    correct: opts.indexOf(answer),
    ms: Math.min(22_000, 9_000 + 1_400 * gears.length),
  };
}

export function createRounds(seed: string, difficulty: DifficultyId = "normal"): Round[] {
  const rng = createRng(`gears:${seed}:${difficulty}`);
  const plan = PLANS[difficulty];
  const plans = [...plan.fixed, ...rng.shuffle(plan.mixed)];
  return plans.map((p, index) => {
    for (let attempt = 0; ; attempt++) {
      // Shrink a stubborn plan a little rather than loop for long.
      const q = attempt > 60 ? { ...p, n: Math.max(3, p.n - 1), belts: 0 } : p;
      const r = build(rng, q, index);
      if (r) return r;
    }
  });
}

export const speedCurve = (ms: number): SpeedCurve => ({ max: 150, windowMs: ms, fastestMs: 1500, power: 1.5 });

export interface Answer extends RoundOutcome {
  correct: boolean;
  picked: number | null;
  speed: number;
  multiplier: number;
}

export function scoreAnswer(r: Round, picked: number | null, ms: number, streak: number): Answer {
  const correct = picked === r.correct;
  if (!correct) return { correct, picked, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const c = speedCurve(r.ms);
  const speed = speedBonus(ms, c);
  const multiplier = comboMultiplier(streak);
  return { correct, picked, speed, multiplier, points: Math.round((100 + speed) * multiplier), quality: 0.5 + 0.5 * (speed / c.max) };
}

/** SVG path of a gear centred on the origin. */
export function gearPath(teeth: number): string {
  const r = radiusOf(teeth);
  const ro = r + TIP;
  const ri = r - TIP * 0.95;
  const step = (Math.PI * 2) / teeth;
  const pts: string[] = [];
  const at = (rad: number, a: number) => `${(Math.cos(a) * rad).toFixed(2)},${(Math.sin(a) * rad).toFixed(2)}`;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    pts.push(at(ri, a - step * 0.5), at(ri, a - step * 0.28), at(ro, a - step * 0.16), at(ro, a + step * 0.16), at(ri, a + step * 0.28));
  }
  return `M${pts.join("L")}Z`;
}

/** The two straight runs of a belt between equal pulleys on a and b. */
export function beltLines(a: { x: number; y: number }, b: { x: number; y: number }, crossed: boolean): [number, number, number, number][] {
  const phi = Math.atan2(b.y - a.y, b.x - a.x);
  const p = PULLEY;
  if (!crossed) {
    return [1, -1].map((s) => {
      const nx = Math.cos(phi + (s * Math.PI) / 2) * p;
      const ny = Math.sin(phi + (s * Math.PI) / 2) * p;
      return [a.x + nx, a.y + ny, b.x + nx, b.y + ny];
    });
  }
  const d = dist(a, b);
  const al = Math.acos(Math.min(1, (2 * p) / d));
  return [1, -1].map((s) => {
    const ux = Math.cos(phi + s * al) * p;
    const uy = Math.sin(phi + s * al) * p;
    return [a.x + ux, a.y + uy, b.x - ux, b.y - uy];
  });
}
