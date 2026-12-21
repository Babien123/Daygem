import { createRng, type Rng } from "@/platform/rng";

/*
 * Herd: skittish wisps of light drift around a dark meadow and shy away from your
 * lantern. Circle round behind them and nudge the flock into the glowing ring.
 * Rocks get in the way; later meadows have dark hollows that swallow a wisp for
 * good. Four meadows, 22 seconds each. Meadows follow the day's seed.
 */

export const W = 100;
export const H = 140;
export const ROUNDS = 4;
export const ROUND_T = 22;
export const FEAR = 27;
export const SHEP_V = 95;
export const KEY_V = 78;
export const WR = 2.2;
export const SR = 3;
export const POINTS = 20;

export interface Circle {
  x: number;
  y: number;
  r: number;
}
export interface Meadow {
  n: number;
  pen: Circle;
  rocks: Circle[];
  hollows: Circle[];
  wisps: { x: number; y: number }[];
  shepherd: { x: number; y: number };
  speed: number;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const far = (c: { x: number; y: number }, list: Circle[], gap: number) => list.every((o) => Math.hypot(o.x - c.x, o.y - c.y) > o.r + gap);

/** Meadow n of the day: where the ring is, the rocks and hollows, and where the wisps start. */
export function createMeadow(seed: string, n = 1): Meadow {
  const r = createRng(`herd:${seed}:${n}`);
  const top = r.next() < 0.5;
  const pen: Circle = { x: r.range(24, 76), y: top ? r.range(20, 34) : r.range(106, 120), r: n >= 3 ? 10.5 : 12 };
  // The flock starts on the far half, around one spot.
  const fx = r.range(28, 72);
  const fy = top ? r.range(92, 108) : r.range(32, 48);
  const rocks: Circle[] = [];
  const nr = n === 1 ? 0 : Math.min(4, n);
  for (let k = 0; k < 60 && rocks.length < nr; k++) {
    const c = { x: r.range(14, 86), y: r.range(46, 94), r: r.range(4.5, 7.5) };
    if (far(c, [pen], 12) && far(c, rocks, 12) && Math.hypot(c.x - fx, c.y - fy) > c.r + 14) rocks.push(c);
  }
  const hollows: Circle[] = [];
  const nh = n < 3 ? 0 : n - 2;
  for (let k = 0; k < 60 && hollows.length < nh; k++) {
    const side = r.next() < 0.5;
    const c = { x: side ? r.range(10, 22) : r.range(78, 90), y: r.range(40, 100), r: r.range(5.5, 7) };
    if (far(c, [pen], 14) && far(c, rocks, 8) && far(c, hollows, 14) && Math.hypot(c.x - fx, c.y - fy) > c.r + 16) hollows.push(c);
  }
  const count = 4 + n;
  const wisps: { x: number; y: number }[] = [];
  for (let k = 0; k < 200 && wisps.length < count; k++) {
    const a = r.range(0, Math.PI * 2);
    const d = r.range(0, 12);
    const p = { x: clamp(fx + Math.cos(a) * d, 8, 92), y: clamp(fy + Math.sin(a) * d, 8, 132) };
    if (far(p, rocks, 3) && wisps.every((o) => Math.hypot(o.x - p.x, o.y - p.y) > 4)) wisps.push(p);
  }
  while (wisps.length < count) wisps.push({ x: fx, y: fy });
  // You start at the ring, so the first job is always getting round behind the flock.
  const shepherd = { x: pen.x, y: pen.y };
  return { n, pen, rocks, hollows, wisps, shepherd, speed: 34 + n * 3 };
}

export interface Wisp {
  x: number;
  y: number;
  vx: number;
  vy: number;
  wander: number;
  state: "free" | "penned" | "lost";
  /** Seconds since it changed state (for the animation). */
  st: number;
  id: number;
}

export type HerdEvent =
  | { kind: "pen"; x: number; y: number; points: number; left: number }
  | { kind: "lost"; x: number; y: number }
  | { kind: "startle"; x: number; y: number }
  | { kind: "round"; round: number; penned: number; total: number; bonus: number }
  | { kind: "next"; round: number }
  | { kind: "over" };

export class HerdSim {
  seed: string;
  meadow: Meadow;
  wisps: Wisp[] = [];
  x: number;
  y: number;
  /** Where the pointer wants the shepherd, or null. */
  target: { x: number; y: number } | null = null;
  /** Keyboard push, -1..1 per axis. */
  kx = 0;
  ky = 0;
  t = 0;
  roundT = 0;
  score = 0;
  penned = 0;
  lost = 0;
  missed = 0;
  over = false;
  started = false;
  pause = 0;
  private rng: Rng;

  constructor(seed: string) {
    this.seed = seed;
    this.meadow = createMeadow(seed, 1);
    this.rng = createRng(`herd-wander:${seed}:1`);
    this.x = this.meadow.shepherd.x;
    this.y = this.meadow.shepherd.y;
    this.load();
  }

  private load() {
    this.wisps = this.meadow.wisps.map((p, i) => ({ x: p.x, y: p.y, vx: 0, vy: 0, wander: this.rng.range(0, Math.PI * 2), state: "free", st: 0, id: i }));
  }

  get left() {
    return Math.max(0, ROUND_T - this.roundT);
  }
  get free() {
    return this.wisps.filter((w) => w.state === "free").length;
  }

  point(x: number, y: number) {
    this.target = { x: clamp(x, SR, W - SR), y: clamp(y, SR, H - SR) };
    this.started = true;
  }
  keys(x: number, y: number) {
    this.kx = x;
    this.ky = y;
    if (x || y) {
      this.started = true;
      this.target = null;
    }
  }

  step(dt: number): HerdEvent[] {
    const ev: HerdEvent[] = [];
    if (this.over || !this.started) return ev;
    const n = Math.max(1, Math.ceil(dt / (1 / 120)));
    for (let k = 0; k < n && !this.over; k++) this.sub(dt / n, ev);
    return ev;
  }

  private sub(h: number, ev: HerdEvent[]) {
    this.t += h;
    for (const w of this.wisps) w.st += h;
    if (this.pause > 0) {
      this.pause -= h;
      if (this.pause <= 0) {
        if (this.meadow.n >= ROUNDS) {
          this.over = true;
          ev.push({ kind: "over" });
          return;
        }
        this.meadow = createMeadow(this.seed, this.meadow.n + 1);
        this.rng = createRng(`herd-wander:${this.seed}:${this.meadow.n}`);
        this.load();
        this.roundT = 0;
        this.target = null;
        this.x = this.meadow.shepherd.x;
        this.y = this.meadow.shepherd.y;
        ev.push({ kind: "next", round: this.meadow.n });
      }
      return;
    }
    this.roundT += h;
    this.moveShepherd(h);
    const m = this.meadow;
    const free = this.wisps.filter((w) => w.state === "free");
    let cx = 0;
    let cy = 0;
    for (const w of free) {
      cx += w.x;
      cy += w.y;
    }
    if (free.length) {
      cx /= free.length;
      cy /= free.length;
    }
    for (const w of free) {
      let ax = 0;
      let ay = 0;
      const dx = w.x - this.x;
      const dy = w.y - this.y;
      const d = Math.hypot(dx, dy) || 0.01;
      if (d < FEAR) {
        const f = 300 * Math.pow(1 - d / FEAR, 1.3);
        ax += (dx / d) * f;
        ay += (dy / d) * f;
      }
      // Stay with the flock, but not too close to a neighbour.
      const cd = Math.hypot(cx - w.x, cy - w.y);
      if (cd > 4) {
        ax += ((cx - w.x) / cd) * 14;
        ay += ((cy - w.y) / cd) * 14;
      }
      for (const o of free) {
        if (o === w) continue;
        const ox = w.x - o.x;
        const oy = w.y - o.y;
        const od = Math.hypot(ox, oy);
        if (od < 6 && od > 0.01) {
          ax += (ox / od) * 90 * (1 - od / 6);
          ay += (oy / od) * 90 * (1 - od / 6);
        }
      }
      w.wander += (this.rng.next() - 0.5) * 6 * h;
      const calm = d < FEAR ? 0.3 : 1;
      ax += Math.cos(w.wander) * 16 * calm;
      ay += Math.sin(w.wander) * 16 * calm;
      // Soft walls and rocks.
      const edge = 7;
      if (w.x < edge) ax += (edge - w.x) * 30;
      if (w.x > W - edge) ax -= (w.x - (W - edge)) * 30;
      if (w.y < edge) ay += (edge - w.y) * 30;
      if (w.y > H - edge) ay -= (w.y - (H - edge)) * 30;
      for (const rk of m.rocks) {
        const rx = w.x - rk.x;
        const ry = w.y - rk.y;
        const rd = Math.hypot(rx, ry) || 0.01;
        if (rd < rk.r + 5) {
          ax += (rx / rd) * 60 * (1 - (rd - rk.r) / 5);
          ay += (ry / rd) * 60 * (1 - (rd - rk.r) / 5);
        }
      }
      w.vx += ax * h;
      w.vy += ay * h;
      const damp = 1 - Math.min(1, h * 2.2);
      w.vx *= damp;
      w.vy *= damp;
      const sp = Math.hypot(w.vx, w.vy);
      const max = d < FEAR ? m.speed : m.speed * 0.4;
      if (sp > max) {
        w.vx *= max / sp;
        w.vy *= max / sp;
      }
      w.x = clamp(w.x + w.vx * h, WR, W - WR);
      w.y = clamp(w.y + w.vy * h, WR, H - WR);
      for (const rk of m.rocks) {
        const rx = w.x - rk.x;
        const ry = w.y - rk.y;
        const rd = Math.hypot(rx, ry) || 0.01;
        if (rd < rk.r + WR) {
          w.x = rk.x + (rx / rd) * (rk.r + WR);
          w.y = rk.y + (ry / rd) * (rk.r + WR);
        }
      }
      if (Math.hypot(w.x - m.pen.x, w.y - m.pen.y) < m.pen.r - WR) {
        w.state = "penned";
        w.st = 0;
        this.penned++;
        this.score += POINTS;
        ev.push({ kind: "pen", x: w.x, y: w.y, points: POINTS, left: this.free });
        continue;
      }
      for (const ho of m.hollows) {
        if (Math.hypot(w.x - ho.x, w.y - ho.y) < ho.r - 1) {
          w.state = "lost";
          w.st = 0;
          this.lost++;
          ev.push({ kind: "lost", x: w.x, y: w.y });
          break;
        }
      }
    }
    // Penned wisps circle slowly inside the ring.
    for (const w of this.wisps) {
      if (w.state !== "penned") continue;
      const a = Math.atan2(w.y - m.pen.y, w.x - m.pen.x) + h * 0.8;
      const rr = Math.min(Math.hypot(w.x - m.pen.x, w.y - m.pen.y), m.pen.r * 0.55 + (w.id % 3) * 1.4);
      w.x = m.pen.x + Math.cos(a) * rr;
      w.y = m.pen.y + Math.sin(a) * rr;
    }
    if (this.free === 0 || this.roundT >= ROUND_T) {
      const total = this.wisps.length;
      const inPen = this.wisps.filter((w) => w.state === "penned").length;
      this.missed += total - inPen;
      const bonus = inPen === total ? 30 + Math.round(this.left * 3) : 0;
      this.score += bonus;
      this.pause = 1.3;
      ev.push({ kind: "round", round: m.n, penned: inPen, total, bonus });
    }
  }

  private moveShepherd(h: number) {
    let vx = this.kx * KEY_V;
    let vy = this.ky * KEY_V;
    if (this.target && !this.kx && !this.ky) {
      const dx = this.target.x - this.x;
      const dy = this.target.y - this.y;
      const d = Math.hypot(dx, dy);
      const v = Math.min(SHEP_V, d * 12);
      if (d > 0.01) {
        vx = (dx / d) * v;
        vy = (dy / d) * v;
      }
    }
    this.x = clamp(this.x + vx * h, SR, W - SR);
    this.y = clamp(this.y + vy * h, SR, H - SR);
    for (const rk of this.meadow.rocks) {
      const rx = this.x - rk.x;
      const ry = this.y - rk.y;
      const rd = Math.hypot(rx, ry) || 0.01;
      if (rd < rk.r + SR) {
        this.x = rk.x + (rx / rd) * (rk.r + SR);
        this.y = rk.y + (ry / rd) * (rk.r + SR);
      }
    }
  }
}

/**
 * A shepherd for tests and the e2e bot: pick the free wisp farthest from the ring,
 * walk round behind it (the side away from the ring) and push. Returns a target point.
 */
export function pilot(s: HerdSim): { x: number; y: number } | null {
  if (s.over || s.pause > 0) return null;
  const pen = s.meadow.pen;
  const free = s.wisps.filter((w) => w.state === "free");
  if (!free.length) return null;
  let w = free[0]!;
  for (const o of free) if (Math.hypot(o.x - pen.x, o.y - pen.y) > Math.hypot(w.x - pen.x, w.y - pen.y)) w = o;
  const px = pen.x - w.x;
  const py = pen.y - w.y;
  const pd = Math.hypot(px, py) || 1;
  const ux = px / pd;
  const uy = py / pd;
  // Behind the wisp, on the line from the ring through it.
  const bx = w.x - ux * 10;
  const by = w.y - uy * 10;
  const sx = s.x - w.x;
  const sy = s.y - w.y;
  const along = sx * ux + sy * uy;
  if (along > -4) {
    // On the wrong side: swing wide round it.
    const side = sx * -uy + sy * ux >= 0 ? 1 : -1;
    return { x: clamp(w.x - uy * side * 22 - ux * 6, 4, W - 4), y: clamp(w.y + ux * side * 22 - uy * 6, 4, H - 4) };
  }
  if (Math.hypot(s.x - bx, s.y - by) > 5) return { x: clamp(bx, 4, W - 4), y: clamp(by, 4, H - 4) };
  return { x: clamp(w.x - ux * 4, 4, W - 4), y: clamp(w.y - uy * 4, 4, H - 4) };
}
