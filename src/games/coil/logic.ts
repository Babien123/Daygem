import { createRng, type Rng } from "@/platform/rng";

/*
 * Coil: steer a growing snake of light around an 18x18 grid and eat gems.
 * Every gem makes you longer and a little faster. Eat the next gem quickly to
 * keep a streak going; every fifth gem a golden one appears for a few seconds.
 * Gem positions follow the day's seed, so everyone gets the same sequence.
 */

export const G = 18;
export type Dir = "up" | "down" | "left" | "right";
export const DV: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPP: Record<Dir, Dir> = { up: "down", down: "up", left: "right", right: "left" };
export interface Cell {
  x: number;
  y: number;
}
export type CoilEvent =
  | { kind: "eat"; at: Cell; points: number; streak: number; golden: boolean }
  | { kind: "golden"; at: Cell }
  | { kind: "goldenGone" }
  | { kind: "turn" }
  | { kind: "dead"; at: Cell; why: "wall" | "self" };

export const STREAK_WINDOW = 4.5;
export const gemPoints = (streak: number) => 10 + 5 * Math.min(streak - 1, 8);

export class CoilSim {
  body: Cell[];
  dir: Dir = "right";
  queue: Dir[] = [];
  gem: Cell;
  golden: (Cell & { ttl: number }) | null = null;
  eaten = 0;
  score = 0;
  streak = 0;
  sinceEat = 0;
  /** fraction of the way to the next step, for smooth drawing */
  progress = 0;
  over = false;
  grow = 0;
  t = 0;
  private rng: Rng;

  constructor(seed: string) {
    this.rng = createRng(`coil:${seed}`);
    const y = Math.floor(G / 2);
    this.body = [{ x: 6, y }, { x: 5, y }, { x: 4, y }];
    this.gem = this.place();
  }

  get speed() {
    return Math.min(15, 7 + this.eaten * 0.22);
  }

  private free(c: Cell) {
    return !this.body.some((b) => b.x === c.x && b.y === c.y) && !(this.gem && this.gem.x === c.x && this.gem.y === c.y) && !(this.golden && this.golden.x === c.x && this.golden.y === c.y);
  }
  private place(): Cell {
    for (let k = 0; k < 200; k++) {
      const c = { x: this.rng.int(1, G - 2), y: this.rng.int(1, G - 2) };
      const head = this.body[0]!;
      if (this.free(c) && Math.abs(c.x - head.x) + Math.abs(c.y - head.y) > 3) return c;
    }
    for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) if (this.free({ x, y })) return { x, y };
    return { x: 0, y: 0 };
  }

  turn(d: Dir) {
    const last = this.queue[this.queue.length - 1] ?? this.dir;
    if (d === last || d === OPP[last] || this.queue.length >= 3) return false;
    this.queue.push(d);
    return true;
  }

  step(dt: number): CoilEvent[] {
    const ev: CoilEvent[] = [];
    if (this.over) return ev;
    this.t += dt;
    this.sinceEat += dt;
    if (this.golden) {
      this.golden.ttl -= dt;
      if (this.golden.ttl <= 0) {
        this.golden = null;
        ev.push({ kind: "goldenGone" });
      }
    }
    this.progress += dt * this.speed;
    while (this.progress >= 1 && !this.over) {
      this.progress -= 1;
      this.advance(ev);
    }
    return ev;
  }

  private advance(ev: CoilEvent[]) {
    const nd = this.queue.shift();
    if (nd) {
      this.dir = nd;
      ev.push({ kind: "turn" });
    }
    const [dx, dy] = DV[this.dir];
    const head = this.body[0]!;
    const next = { x: head.x + dx, y: head.y + dy };
    if (next.x < 0 || next.y < 0 || next.x >= G || next.y >= G) {
      this.over = true;
      ev.push({ kind: "dead", at: head, why: "wall" });
      return;
    }
    // The tail moves out of the way this step unless we are growing.
    const body = this.grow > 0 ? this.body : this.body.slice(0, -1);
    if (body.some((b) => b.x === next.x && b.y === next.y)) {
      this.over = true;
      ev.push({ kind: "dead", at: next, why: "self" });
      return;
    }
    this.body.unshift(next);
    if (this.grow > 0) this.grow--;
    else this.body.pop();
    const eat = (golden: boolean) => {
      this.streak = this.sinceEat <= STREAK_WINDOW || this.eaten === 0 ? this.streak + 1 : 1;
      this.sinceEat = 0;
      const points = golden ? 50 + 5 * Math.min(this.streak, 10) : gemPoints(this.streak);
      this.score += points;
      ev.push({ kind: "eat", at: next, points, streak: this.streak, golden });
    };
    if (next.x === this.gem.x && next.y === this.gem.y) {
      this.eaten++;
      this.grow += 2;
      eat(false);
      this.gem = this.place();
      if (this.eaten % 5 === 0 && !this.golden) {
        const g = this.place();
        this.golden = { ...g, ttl: 6 };
        ev.push({ kind: "golden", at: g });
      }
    } else if (this.golden && next.x === this.golden.x && next.y === this.golden.y) {
      this.golden = null;
      this.grow += 1;
      eat(true);
    }
  }
}
