import { createRng, type Rng } from "@/platform/rng";

/*
 * Shatter: gems are tossed up from below. Swipe through them to shatter them
 * before they fall. Don't touch the bombs. Three lives: a dropped gem or a
 * sliced bomb costs one. Three or more gems in one swipe is a combo.
 * The toss pattern follows the day's seed. Field: 100 wide, 140 tall.
 */

export const W = 100;
export const H = 140;
export const GRAVITY = 90;
export const LIVES = 3;

export type ThingKind = "gem" | "gold" | "bomb";
export interface Thing {
  id: number;
  kind: ThingKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: number;
  rot: number;
  spin: number;
}
export type ShatterEvent =
  | { kind: "slice"; thing: Thing; angle: number; points: number }
  | { kind: "bomb"; thing: Thing }
  | { kind: "drop"; thing: Thing }
  | { kind: "combo"; n: number; bonus: number; x: number; y: number }
  | { kind: "toss"; n: number }
  | { kind: "over" };

/** Distance from point p to the segment a-b. */
export function segDist(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}

export class ShatterSim {
  things: Thing[] = [];
  lives = LIVES;
  score = 0;
  sliced = 0;
  t = 0;
  over = false;
  wave = 0;
  private next = 0.8;
  private ids = 0;
  private rng: Rng;
  private stroke = { n: 0, x: 0, y: 0 };

  constructor(seed: string) {
    this.rng = createRng(`shatter:${seed}`);
  }

  private toss(ev: ShatterEvent[]) {
    const w = ++this.wave;
    const n = Math.min(6, 1 + Math.floor(this.rng.next() * (1.5 + w / 5)));
    const bombChance = w < 3 ? 0 : Math.min(0.28, 0.08 + w * 0.012);
    const spread = this.rng.next() < 0.3 ? 0 : 1;
    for (let k = 0; k < n; k++) {
      const x = spread ? this.rng.range(14, 86) : 50 + (k - (n - 1) / 2) * 9;
      let kind: ThingKind = "gem";
      const roll = this.rng.next();
      if (roll < bombChance && k > 0) kind = "bomb";
      else if (roll > 0.96) kind = "gold";
      this.things.push({
        id: ++this.ids,
        kind,
        x,
        y: H + 6,
        vx: (50 - x) * this.rng.range(0.25, 0.55) + this.rng.range(-6, 6),
        vy: -this.rng.range(122, 142),
        r: kind === "bomb" ? 5 : kind === "gold" ? 5.2 : this.rng.range(5.2, 6.6),
        color: this.rng.int(0, 5),
        rot: this.rng.range(0, 6),
        spin: this.rng.range(-3, 3),
      });
    }
    ev.push({ kind: "toss", n });
    this.next = Math.max(0.75, 2.1 - w * 0.04) + this.rng.range(0, 0.5);
  }

  step(dt: number): ShatterEvent[] {
    const ev: ShatterEvent[] = [];
    if (this.over) return ev;
    this.t += dt;
    this.next -= dt;
    if (this.next <= 0) this.toss(ev);
    for (let i = this.things.length - 1; i >= 0; i--) {
      const o = this.things[i]!;
      o.vy += GRAVITY * dt;
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      o.rot += o.spin * dt;
      if (o.x < o.r) (o.x = o.r), (o.vx = Math.abs(o.vx) * 0.6);
      if (o.x > W - o.r) (o.x = W - o.r), (o.vx = -Math.abs(o.vx) * 0.6);
      if (o.vy > 0 && o.y > H + 10) {
        this.things.splice(i, 1);
        if (o.kind !== "bomb") {
          this.lives--;
          ev.push({ kind: "drop", thing: o });
          if (this.lives <= 0) this.end(ev);
        }
      }
    }
    return ev;
  }

  private end(ev: ShatterEvent[]) {
    if (this.over) return;
    this.over = true;
    ev.push({ kind: "over" });
  }

  /** One segment of a swipe. Call endStroke() when the finger lifts. */
  slice(ax: number, ay: number, bx: number, by: number): ShatterEvent[] {
    const ev: ShatterEvent[] = [];
    if (this.over) return ev;
    const angle = Math.atan2(by - ay, bx - ax);
    for (let i = this.things.length - 1; i >= 0; i--) {
      const o = this.things[i]!;
      if (segDist(o.x, o.y, ax, ay, bx, by) > o.r + 1.2) continue;
      this.things.splice(i, 1);
      if (o.kind === "bomb") {
        this.lives--;
        ev.push({ kind: "bomb", thing: o });
        if (this.lives <= 0) this.end(ev);
        continue;
      }
      const points = o.kind === "gold" ? 30 : 10;
      this.score += points;
      this.sliced++;
      this.stroke.n++;
      this.stroke.x = o.x;
      this.stroke.y = o.y;
      ev.push({ kind: "slice", thing: o, angle, points });
    }
    return ev;
  }

  endStroke(): ShatterEvent[] {
    const n = this.stroke.n;
    const out: ShatterEvent[] = [];
    if (n >= 3 && !this.over) {
      const bonus = n * 10;
      this.score += bonus;
      out.push({ kind: "combo", n, bonus, x: this.stroke.x, y: this.stroke.y });
    }
    this.stroke = { n: 0, x: 0, y: 0 };
    return out;
  }
}
