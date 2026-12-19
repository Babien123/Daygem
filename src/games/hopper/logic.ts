import { createRng } from "@/platform/rng";

/*
 * Hopper: a runner that never stops. Tap to jump (hold for a higher jump),
 * tap again in the air for a second jump. The course climbs and drops, with
 * spikes, spinning saws, floating ledges, coins, gems and the odd shield.
 * World units: the view is 160 wide and 90 tall; ground heights vary.
 */

export const VW = 160;
export const VH = 90;
export const PX = 34;
export const SIZE = 7;
export const GRAVITY = 560;
export const JUMP_V = -200;
export const CUT_V = -85;
export const DOUBLE_V = -175;
export const BASE = 70;

export const speedAt = (t: number) => Math.min(128, 56 + t * 1.5);

export interface Platform {
  x0: number;
  x1: number;
  top: number;
  /** A thin floating ledge (you can only land on it from above). */
  ledge?: boolean;
}
export interface Spike {
  x: number;
  w: number;
  top: number;
  passed?: boolean;
}
export interface Saw {
  x: number;
  y: number;
  r: number;
  amp: number;
  phase: number;
}
export type PickKind = "coin" | "gem" | "shield";
export interface Pick {
  x: number;
  y: number;
  kind: PickKind;
  taken?: boolean;
}
export interface Course {
  platforms: Platform[];
  spikes: Spike[];
  saws: Saw[];
  picks: Pick[];
}

export function sawY(s: Saw, t: number) {
  return s.y + Math.sin(t * 2.2 + s.phase) * s.amp;
}

export function createCourse(seed: string, length = 30000): Course {
  const rng = createRng(`hopper2:${seed}`);
  const platforms: Platform[] = [];
  const spikes: Spike[] = [];
  const saws: Saw[] = [];
  const picks: Pick[] = [];
  let x = 0;
  let top = BASE;
  platforms.push({ x0: 0, x1: 240, top });
  x = 240;
  const arc = (x0: number, x1: number, y0: number, h: number, n: number) => {
    for (let k = 0; k < n; k++) {
      const f = n === 1 ? 0.5 : k / (n - 1);
      picks.push({ x: x0 + (x1 - x0) * f, y: y0 - Math.sin(f * Math.PI) * h, kind: "coin" });
    }
  };
  while (x < length) {
    const lv = Math.min(1, x / 12000);
    const piece = rng.next();
    const gap = rng.range(16 + lv * 8, 26 + lv * 20);
    if (piece < 0.18 && x > 600) {
      // A long gap with a floating ledge in the middle.
      const span = rng.range(70, 90 + lv * 20);
      const ledgeTop = top - rng.range(10, 18);
      const lx = x + span / 2 - 22;
      platforms.push({ x0: lx, x1: lx + 44, top: ledgeTop, ledge: true });
      arc(lx + 6, lx + 38, ledgeTop - 8, 4, 4);
      if (rng.next() < 0.25) picks.push({ x: lx + 22, y: ledgeTop - 34, kind: "gem" });
      x += span;
    } else {
      x += gap;
      if (rng.next() < 0.55) arc(x - gap - 4, x + 4, top - 10, 18, 5);
    }
    // Next ground piece: a step up or down, never too steep.
    const dTop = rng.next() < 0.35 ? 0 : rng.range(-12, 12);
    top = Math.max(52, Math.min(78, top + dTop));
    const len = rng.range(90, 200);
    platforms.push({ x0: x, x1: x + len, top });
    // Hazards on the ground piece, with room to land before and after.
    const room0 = 46 + lv * 18;
    const room1 = 40 + lv * 18;
    if (len > room0 + room1 + 10) {
      const roll = rng.next();
      if (roll < 0.5 + lv * 0.25) {
        const sx = x + rng.range(room0, len - room1);
        if (roll < 0.22 && x > 1500) {
          // A spinning saw that bobs: time your jump.
          saws.push({ x: sx + 4, y: top - 9, r: 5, amp: rng.range(0, 6 + lv * 6), phase: rng.range(0, 6) });
        } else {
          const n = lv > 0.35 && rng.next() < 0.4 ? 2 : 1;
          for (let k = 0; k < n; k++) spikes.push({ x: sx + k * 8, w: 8, top });
          if (rng.next() < 0.5) arc(sx - 14, sx + n * 8 + 14, top - 14, 16, 4);
        }
      } else if (rng.next() < 0.6) {
        arc(x + 30, x + 30 + 36, top - 8, 0.1, 5);
      }
      if (rng.next() < 0.06 && x > 2000) picks.push({ x: x + len / 2, y: top - 26, kind: "shield" });
    }
    x += len;
  }
  return { platforms, spikes, saws, picks };
}

export type HopEvent =
  | { kind: "pick"; pick: Pick }
  | { kind: "jump"; double: boolean }
  | { kind: "land"; hard: boolean }
  | { kind: "near"; x: number; y: number }
  | { kind: "shield"; x: number; y: number }
  | { kind: "crash"; why: "gap" | "spike" | "saw" | "wall" };

export class HopperSim {
  t = 0;
  /** distance scrolled */
  d = 0;
  y: number;
  vy = 0;
  grounded = true;
  jumps = 0;
  over = false;
  coins = 0;
  gems = 0;
  near = 0;
  shield = false;
  holding = false;
  /** Brief grace after a shield pops so you don't die on the same spike. */
  private grace = 0;
  constructor(readonly course: Course) {
    this.y = course.platforms[0]!.top - SIZE;
  }

  /** World x of the runner's left edge. */
  get x() {
    return this.d + PX;
  }
  get score() {
    return scoreHopper(this.d, this.coins, this.gems, this.near);
  }
  /** Highest surface under the runner's feet span (or undefined over a gap). */
  support(x0: number, x1: number, feet: number): Platform | undefined {
    let best: Platform | undefined;
    for (const p of this.course.platforms) {
      if (p.x0 > x1) break;
      if (x1 <= p.x0 + 0.5 || x0 >= p.x1 - 0.5) continue;
      if (p.top < feet - 0.5) continue; // above our feet
      if (!best || p.top < best.top) best = p;
    }
    return best;
  }
  press(): HopEvent[] {
    this.holding = true;
    if (this.over) return [];
    if (this.grounded) {
      this.vy = JUMP_V;
      this.grounded = false;
      this.jumps = 1;
      return [{ kind: "jump", double: false }];
    }
    if (this.jumps < 2) {
      this.vy = DOUBLE_V;
      this.jumps = 2;
      return [{ kind: "jump", double: true }];
    }
    return [];
  }
  release() {
    this.holding = false;
    if (!this.grounded && this.vy < CUT_V) this.vy = CUT_V;
  }
  private hit(why: "spike" | "saw", ev: HopEvent[]): boolean {
    if (this.grace > 0) return false;
    if (this.shield) {
      this.shield = false;
      this.grace = 0.8;
      this.vy = Math.min(this.vy, -150);
      this.grounded = false;
      this.jumps = 1;
      ev.push({ kind: "shield", x: PX + SIZE / 2, y: this.y });
      return false;
    }
    this.over = true;
    ev.push({ kind: "crash", why });
    return true;
  }
  step(dt: number): HopEvent[] {
    if (this.over) return [];
    const ev: HopEvent[] = [];
    this.t += dt;
    this.grace = Math.max(0, this.grace - dt);
    const dx = speedAt(this.t) * dt;
    // Wall check: running into the side of a higher piece of ground.
    const feet = this.y + SIZE;
    const ahead = this.x + SIZE + dx;
    for (const p of this.course.platforms) {
      if (p.x0 > ahead + 1) break;
      if (p.ledge) continue;
      if (p.x0 >= this.x + SIZE - 0.5 && p.x0 <= ahead && p.top < feet - 1.5) {
        this.over = true;
        ev.push({ kind: "crash", why: "wall" });
        return ev;
      }
    }
    this.d += dx;
    const x0 = this.x;
    const x1 = x0 + SIZE;
    if (!this.grounded) {
      this.vy += GRAVITY * dt * (this.vy > 0 ? 1.15 : 1);
      const ny = this.y + this.vy * dt;
      const p = this.support(x0, x1, this.y + SIZE);
      if (this.vy > 0 && p && ny + SIZE >= p.top) {
        const hard = this.vy > 230;
        this.y = p.top - SIZE;
        this.vy = 0;
        this.grounded = true;
        this.jumps = 0;
        ev.push({ kind: "land", hard });
      } else this.y = ny;
    } else {
      const p = this.support(x0, x1, this.y + SIZE);
      if (!p || p.top > this.y + SIZE + 0.5) {
        this.grounded = false;
        this.jumps = 1; // walked off an edge: one jump left
      } else this.y = p.top - SIZE;
    }
    if (this.y > VH + 10) {
      this.over = true;
      ev.push({ kind: "crash", why: "gap" });
      return ev;
    }
    for (const s of this.course.spikes) {
      if (s.x > x1 + 2) break;
      if (s.x + s.w < x0 - 2) continue;
      if (this.y + SIZE > s.top - 4.5 && x1 > s.x + 1.5 && x0 < s.x + s.w - 1.5) {
        if (this.hit("spike", ev)) return ev;
      } else if (!s.passed && x0 > s.x + s.w) {
        s.passed = true;
        // A close shave over a spike is worth a little.
        if (this.y + SIZE > s.top - 16) {
          this.near++;
          ev.push({ kind: "near", x: s.x - this.d + s.w / 2, y: s.top - 12 });
        }
      }
    }
    for (const s of this.course.saws) {
      if (s.x - s.r > x1 + 2) break;
      if (s.x + s.r < x0 - 2) continue;
      const sy = sawY(s, this.t);
      const cx = Math.max(x0, Math.min(s.x, x1));
      const cy = Math.max(this.y, Math.min(sy, this.y + SIZE));
      if (Math.hypot(cx - s.x, cy - sy) < s.r - 1) if (this.hit("saw", ev)) return ev;
    }
    for (const c of this.course.picks) {
      if (c.taken || c.x < x0 - 6) continue;
      if (c.x > x1 + 6) break;
      const r = c.kind === "coin" ? 2.6 : 4;
      if (c.x > x0 - r && c.x < x1 + r && c.y > this.y - r && c.y < this.y + SIZE + r) {
        c.taken = true;
        if (c.kind === "coin") this.coins++;
        if (c.kind === "gem") this.gems++;
        if (c.kind === "shield") this.shield = true;
        ev.push({ kind: "pick", pick: c });
      }
    }
    return ev;
  }
}

export const scoreHopper = (distance: number, coins: number, gems = 0, near = 0) => Math.floor(distance / 10) + coins * 10 + gems * 50 + near * 5;
