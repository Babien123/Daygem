import { createRng } from "@/platform/rng";

/*
 * Hopper: a runner that never stops. Tap to jump, tap again in the air for a
 * second jump. Clear the gaps and spikes, grab coins. It keeps getting faster.
 * World units: the view is 160 wide and 90 tall; ground top is at y = 70.
 */

export const VW = 160;
export const VH = 90;
export const GROUND = 70;
export const PX = 34;
export const SIZE = 7;
export const GRAVITY = 520;
export const JUMP_V = -190;
export const DOUBLE_V = -165;

export const speedAt = (t: number) => Math.min(120, 52 + t * 1.6);

export interface Platform {
  x0: number;
  x1: number;
}
export interface Spike {
  x: number;
  w: number;
}
export interface Coin {
  x: number;
  y: number;
  taken?: boolean;
}
export interface Course {
  platforms: Platform[];
  spikes: Spike[];
  coins: Coin[];
}

export function createCourse(seed: string, length = 40000): Course {
  const rng = createRng(`hopper:${seed}`);
  const platforms: Platform[] = [];
  const spikes: Spike[] = [];
  const coins: Coin[] = [];
  let x = 0;
  let first = true;
  while (x < length) {
    const level = Math.min(1, x / 9000);
    const len = first ? 220 : rng.range(80, 190);
    platforms.push({ x0: x, x1: x + len });
    // A spike on longer platforms, away from the edges.
    // A spike on longer platforms, with room to land after it.
    const before = 55 + level * 30;
    const after = 50 + level * 30;
    if (!first && len > before + after + 8 && rng.next() < 0.45 + level * 0.4) {
      const sx = x + rng.range(before, len - after);
      spikes.push({ x: sx, w: 8 });
    }
    if (rng.next() < 0.6) {
      const cx = x + rng.range(20, len - 20);
      const high = rng.next() < 0.4;
      for (let k = 0; k < 3; k++) coins.push({ x: cx + k * 9, y: high ? GROUND - 34 : GROUND - 12 });
    }
    x += len;
    const gap = first ? 20 : rng.range(18 + level * 10, 30 + level * 22);
    // Coins over gaps reward a clean arc.
    if (gap > 0 && rng.next() < 0.5) coins.push({ x: x + gap / 2, y: GROUND - 30 });
    x += gap;
    first = false;
  }
  return { platforms, spikes, coins };
}

export type HopEvent = { kind: "coin"; coin: Coin } | { kind: "jump"; double: boolean } | { kind: "land" } | { kind: "crash"; why: "gap" | "spike" };

export class HopperSim {
  t = 0;
  /** distance scrolled */
  d = 0;
  y = GROUND - SIZE;
  vy = 0;
  grounded = true;
  jumps = 0;
  over = false;
  coins = 0;
  constructor(readonly course: Course) {}

  /** World x of the runner's left edge. */
  get x() {
    return this.d + PX;
  }
  platformUnder(x0: number, x1: number): Platform | undefined {
    return this.course.platforms.find((p) => x1 > p.x0 + 0.5 && x0 < p.x1 - 0.5);
  }
  jump(): HopEvent[] {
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
  step(dt: number): HopEvent[] {
    if (this.over) return [];
    const ev: HopEvent[] = [];
    this.t += dt;
    this.d += speedAt(this.t) * dt;
    const x0 = this.x;
    const x1 = x0 + SIZE;
    if (!this.grounded) {
      this.vy += GRAVITY * dt;
      const ny = this.y + this.vy * dt;
      const p = this.platformUnder(x0, x1);
      if (this.vy > 0 && p && this.y + SIZE <= GROUND + 0.5 && ny + SIZE >= GROUND) {
        this.y = GROUND - SIZE;
        this.vy = 0;
        this.grounded = true;
        this.jumps = 0;
        ev.push({ kind: "land" });
      } else this.y = ny;
    } else if (!this.platformUnder(x0, x1)) {
      this.grounded = false;
      this.jumps = 1; // walked off an edge: one jump left
    }
    if (this.y > VH) {
      this.over = true;
      ev.push({ kind: "crash", why: "gap" });
      return ev;
    }
    for (const s of this.course.spikes) {
      if (s.x > x1 + 2) break;
      if (s.x + s.w < x0) continue;
      // Spike is a triangle 8 tall; count a hit when the runner's feet are below its upper half.
      if (this.y + SIZE > GROUND - 4.5 && x1 > s.x + 1.5 && x0 < s.x + s.w - 1.5) {
        this.over = true;
        ev.push({ kind: "crash", why: "spike" });
        return ev;
      }
    }
    for (const c of this.course.coins) {
      if (c.taken || c.x < x0 - 4) continue;
      if (c.x > x1 + 4) break;
      if (c.x > x0 - 2.5 && c.x < x1 + 2.5 && c.y > this.y - 2.5 && c.y < this.y + SIZE + 2.5) {
        c.taken = true;
        this.coins++;
        ev.push({ kind: "coin", coin: c });
      }
    }
    return ev;
  }
}

export const scoreHopper = (distance: number, coins: number) => Math.floor(distance / 10) + coins * 10;
