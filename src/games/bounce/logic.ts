import { createRng } from "@/platform/rng";

/*
 * Bounce: a ball of light falls through a dark field. Draw short crystal pads
 * (drag, or tap for a flat one) and it bounces off them. Each pad shatters on
 * the bounce, so you keep drawing. Steer it into gems: several gems in one
 * flight chain up. Red thorns appear later. Three lives, 75 seconds.
 * Gem spots and thorns follow the day's seed.
 */

export const W = 100;
export const H = 140;
export const BR = 2.4;
export const LIVES = 3;
export const DURATION = 75;
export const MAX_LEN = 30;
export const MIN_LEN = 6;
export const TAP_LEN = 20;
export const PAD_LIFE = 3.2;
export const MAX_PADS = 2;
export const GEM_R = 3;
export const MAXV = 175;
export const THORN_R = 3;
const REBOUND = 96;
const RESPAWN = 0.9;

export interface Spot {
  x: number;
  y: number;
  gold: boolean;
}
export interface Thorn {
  x: number;
  y: number;
  /** Seconds into the run when it appears and fades. */
  t0: number;
  t1: number;
}
export interface BounceLayout {
  spots: Spot[];
  thorns: Thorn[];
}

/** The day's gem spots (taken in order) and thorn schedule. */
export function createBounce(seed: string): BounceLayout {
  const r = createRng(`bounce:${seed}`);
  const spots: Spot[] = [];
  for (let i = 0; i < 160; i++) spots.push({ x: r.range(10, 90), y: r.range(22, 96), gold: i > 4 && r.next() < 0.1 });
  const thorns: Thorn[] = [];
  for (let t = 16; t < DURATION; t += r.range(8, 12)) {
    const life = r.range(11, 16);
    let x = r.range(12, 88);
    const y = r.range(34, 92);
    // Keep the drop-in column at the top clear.
    if (Math.abs(x - W / 2) < 12 && y < 60) x += x < W / 2 ? -14 : 14;
    thorns.push({ x, y, t0: t, t1: Math.min(DURATION + 1, t + life) });
  }
  return { spots, thorns };
}

export interface Pad {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  age: number;
}
export interface LiveGem extends Spot {
  id: number;
  age: number;
}

export type BounceEvent =
  | { kind: "bounce"; x: number; y: number; pad: Pad }
  | { kind: "wall"; x: number; y: number }
  | { kind: "gem"; x: number; y: number; gold: boolean; points: number; chain: number }
  | { kind: "thorn"; x: number; y: number }
  | { kind: "drop"; x: number }
  | { kind: "respawn" }
  | { kind: "over"; reason: "time" | "lives" };

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Closest point on segment ab to p, and the parameter along it. */
function closest(px: number, py: number, p: Pad) {
  const dx = p.x2 - p.x1;
  const dy = p.y2 - p.y1;
  const l2 = dx * dx + dy * dy || 1;
  const t = clamp(((px - p.x1) * dx + (py - p.y1) * dy) / l2, 0, 1);
  return { x: p.x1 + dx * t, y: p.y1 + dy * t };
}

export class BounceSim {
  layout: BounceLayout;
  x = W / 2;
  y = 18;
  vx = 0;
  vy = 0;
  t = 0;
  lives = LIVES;
  score = 0;
  gemsTaken = 0;
  bestChain = 0;
  chain = 0;
  pads: Pad[] = [];
  gems: LiveGem[] = [];
  next = 0;
  over = false;
  started = false;
  /** Seconds until the ball drops in again after a loss (it hangs at the top meanwhile). */
  wait = 0;
  bounces = 0;

  constructor(seed: string) {
    this.layout = createBounce(seed);
    while (this.gems.length < 3) this.spawnGem();
  }

  get left() {
    return Math.max(0, DURATION - this.t);
  }
  get gravity() {
    return 92 + Math.min(40, this.t * 0.55);
  }
  get live() {
    return this.wait <= 0 && !this.over;
  }

  thornsNow(): Thorn[] {
    return this.layout.thorns.filter((th) => this.t >= th.t0 && this.t < th.t1);
  }

  private spawnGem() {
    const sp = this.layout.spots;
    for (let k = 0; k < 6; k++) {
      const s = sp[this.next % sp.length]!;
      this.next++;
      const clear = this.gems.every((g) => Math.hypot(g.x - s.x, g.y - s.y) > 14) && this.layout.thorns.every((th) => this.t > th.t1 || Math.hypot(th.x - s.x, th.y - s.y) > 10);
      if (clear || k === 5) {
        this.gems.push({ ...s, id: this.next, age: 0 });
        return;
      }
    }
  }

  /** Add a pad from a drawn stroke. Too short strokes become a flat tap pad. Returns the pad. */
  addPad(x1: number, y1: number, x2: number, y2: number): Pad | null {
    if (this.over) return null;
    this.started = true;
    let dx = x2 - x1;
    let dy = y2 - y1;
    let len = Math.hypot(dx, dy);
    if (len < MIN_LEN) {
      x1 = (x1 + x2) / 2 - TAP_LEN / 2;
      x2 = x1 + TAP_LEN;
      y1 = y2 = (y1 + y2) / 2;
      dx = TAP_LEN;
      dy = 0;
      len = TAP_LEN;
    }
    if (len > MAX_LEN) {
      x2 = x1 + (dx / len) * MAX_LEN;
      y2 = y1 + (dy / len) * MAX_LEN;
    }
    const p: Pad = { x1: clamp(x1, 0, W), y1: clamp(y1, 4, H), x2: clamp(x2, 0, W), y2: clamp(y2, 4, H), age: 0 };
    this.pads.push(p);
    while (this.pads.length > MAX_PADS) this.pads.shift();
    return p;
  }

  /** Keyboard pad just under the ball: -1 sends it left, 0 straight up, 1 right. */
  keyPad(dir: -1 | 0 | 1): Pad | null {
    if (this.over) return null;
    const cx = clamp(this.x + this.vx * 0.1, 10, W - 10);
    const cy = clamp(this.y + 9 + Math.max(0, this.vy) * 0.07, 10, H - 6);
    const a = dir * 0.42;
    const hl = 11;
    // Tilted so the high end is on the side the ball should NOT go.
    return this.addPad(cx - Math.cos(a) * hl, cy - Math.sin(a) * hl, cx + Math.cos(a) * hl, cy + Math.sin(a) * hl);
  }

  step(dt: number): BounceEvent[] {
    const ev: BounceEvent[] = [];
    if (this.over || !this.started) return ev;
    const n = Math.max(1, Math.ceil(dt / (1 / 240)));
    for (let k = 0; k < n && !this.over; k++) this.sub(dt / n, ev);
    return ev;
  }

  private sub(h: number, ev: BounceEvent[]) {
    this.t += h;
    for (const p of this.pads) p.age += h;
    this.pads = this.pads.filter((p) => p.age < PAD_LIFE);
    for (const g of this.gems) g.age += h;
    if (this.t >= DURATION) {
      this.over = true;
      ev.push({ kind: "over", reason: "time" });
      return;
    }
    if (this.wait > 0) {
      this.wait -= h;
      if (this.wait <= 0) ev.push({ kind: "respawn" });
      return;
    }
    this.vy += this.gravity * h;
    this.x += this.vx * h;
    this.y += this.vy * h;
    if (this.x < BR) {
      this.x = BR;
      this.vx = Math.abs(this.vx) * 0.85;
      ev.push({ kind: "wall", x: this.x, y: this.y });
    } else if (this.x > W - BR) {
      this.x = W - BR;
      this.vx = -Math.abs(this.vx) * 0.85;
      ev.push({ kind: "wall", x: this.x, y: this.y });
    }
    if (this.y < BR) {
      this.y = BR;
      this.vy = Math.abs(this.vy) * 0.6;
      ev.push({ kind: "wall", x: this.x, y: this.y });
    }
    for (let i = 0; i < this.pads.length; i++) {
      const p = this.pads[i]!;
      const c = closest(this.x, this.y, p);
      let nx = this.x - c.x;
      let ny = this.y - c.y;
      const d = Math.hypot(nx, ny);
      if (d > BR + 0.9) continue;
      if (d < 1e-4) {
        // Exactly on the line: use the pad's upward normal.
        const len = Math.hypot(p.x2 - p.x1, p.y2 - p.y1) || 1;
        nx = (p.y1 - p.y2) / len;
        ny = (p.x2 - p.x1) / len;
        if (ny > 0) {
          nx = -nx;
          ny = -ny;
        }
      } else {
        nx /= d;
        ny /= d;
      }
      const vn = this.vx * nx + this.vy * ny;
      if (vn >= 0) continue;
      this.vx -= 1.9 * vn * nx;
      this.vy -= 1.9 * vn * ny;
      const out = this.vx * nx + this.vy * ny;
      if (out < REBOUND) {
        this.vx += (REBOUND - out) * nx;
        this.vy += (REBOUND - out) * ny;
      }
      this.x = c.x + nx * (BR + 1);
      this.y = c.y + ny * (BR + 1);
      this.pads.splice(i, 1);
      this.chain = 0;
      this.bounces++;
      ev.push({ kind: "bounce", x: c.x, y: c.y, pad: p });
      break;
    }
    const sp = Math.hypot(this.vx, this.vy);
    if (sp > MAXV) {
      this.vx *= MAXV / sp;
      this.vy *= MAXV / sp;
    }
    for (let i = this.gems.length - 1; i >= 0; i--) {
      const g = this.gems[i]!;
      if (g.age < 0.25 || Math.hypot(g.x - this.x, g.y - this.y) > GEM_R + BR + 0.6) continue;
      this.gems.splice(i, 1);
      this.chain++;
      this.bestChain = Math.max(this.bestChain, this.chain);
      const points = (g.gold ? 40 : 10) * Math.min(4, this.chain);
      this.score += points;
      this.gemsTaken++;
      ev.push({ kind: "gem", x: g.x, y: g.y, gold: g.gold, points, chain: this.chain });
      this.spawnGem();
    }
    for (const th of this.thornsNow()) {
      if (this.t - th.t0 < 0.6) continue;
      if (Math.hypot(th.x - this.x, th.y - this.y) < THORN_R + BR) {
        ev.push({ kind: "thorn", x: th.x, y: th.y });
        this.lose(ev);
        return;
      }
    }
    if (this.y > H + BR * 2) {
      ev.push({ kind: "drop", x: this.x });
      this.lose(ev);
    }
  }

  private lose(ev: BounceEvent[]) {
    this.lives--;
    this.chain = 0;
    this.pads = [];
    if (this.lives <= 0) {
      this.over = true;
      ev.push({ kind: "over", reason: "lives" });
      return;
    }
    this.x = W / 2;
    this.y = 18;
    this.vx = 0;
    this.vy = 0;
    this.wait = RESPAWN;
  }
}

/** A copy of the sim for look-ahead (shares the read-only layout). */
function fork(s: BounceSim): BounceSim {
  const c = Object.assign(Object.create(BounceSim.prototype), s) as BounceSim;
  c.pads = s.pads.map((p) => ({ ...p }));
  c.gems = s.gems.map((g) => ({ ...g }));
  return c;
}

/**
 * A simple player for tests and the e2e bot: when the ball falls low, try the three
 * key pads in a quick look-ahead and pick the one that grabs gems and avoids thorns.
 */
export function pilot(s: BounceSim): -1 | 0 | 1 | null {
  if (s.over || !s.live || s.vy <= 0 || s.y < 74) return null;
  if (s.pads.some((p) => Math.min(p.y1, p.y2) > s.y && Math.abs((p.x1 + p.x2) / 2 - s.x) < 14)) return null;
  let best: -1 | 0 | 1 = 0;
  let bestV = -Infinity;
  for (const dir of [0, -1, 1] as const) {
    const c = fork(s);
    c.keyPad(dir);
    let v = 0;
    let bounced = false;
    let near = W;
    // Two seconds: long enough to see the ball come down again, so a pad that only delays a drop loses.
    for (let i = 0; i < 100 && !c.over; i++) {
      for (const e of c.step(1 / 50)) {
        if (e.kind === "gem") v += e.points;
        else if (e.kind === "thorn" || e.kind === "drop") v -= 1000;
        else if (e.kind === "bounce") bounced = true;
      }
      if (c.wait > 0 || c.lives < s.lives) break;
      for (const g of s.gems) near = Math.min(near, Math.hypot(g.x - c.x, g.y - c.y));
    }
    if (!bounced) v -= 500;
    // No gem on any path: take the one that passes closest, or the ball can bounce on one spot all run.
    v -= Math.abs(c.x - 50) * 0.05 + near;
    if (v > bestV) {
      bestV = v;
      best = dir;
    }
  }
  return best;
}
