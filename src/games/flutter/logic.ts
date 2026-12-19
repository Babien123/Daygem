import { createRng, type Rng } from "@/platform/rng";

/*
 * Flutter: tap to flap a little crystal moth through gaps in the crystal pillars.
 * Gaps get tighter and the pillars come faster. Some gaps hold a gem.
 * The field is 100 wide and 140 tall; the moth flies at x = 28.
 */

export const W = 100;
export const H = 140;
export const MX = 28;
export const MR = 3.2;
export const GRAVITY = 380;
export const FLAP_V = -108;
export const PILLAR_W = 13;
export const SPACING = 54;

export interface Pillar {
  x: number;
  gapY: number;
  gapH: number;
  gem: boolean;
  passed?: boolean;
  gemTaken?: boolean;
  /** later pillars drift up and down */
  drift: number;
  phase: number;
}
export type FlutterEvent = { kind: "flap" } | { kind: "pass"; pillar: Pillar; points: number } | { kind: "gem"; x: number; y: number } | { kind: "crash"; why: "pillar" | "floor" | "ceiling" };

export const speedAt = (passed: number) => Math.min(62, 38 + passed * 0.7);
export const gapAt = (passed: number) => Math.max(31, 44 - passed * 0.35);

export class FlutterSim {
  y = H * 0.45;
  vy = 0;
  started = false;
  over = false;
  passed = 0;
  gems = 0;
  score = 0;
  t = 0;
  pillars: Pillar[] = [];
  private rng: Rng;
  private nextX = W + 20;

  constructor(seed: string) {
    this.rng = createRng(`flutter:${seed}`);
    for (let k = 0; k < 4; k++) this.spawn();
  }

  private spawn() {
    const n = this.pillars.length + this.passed;
    const gapH = gapAt(n);
    const prev = this.pillars[this.pillars.length - 1];
    const lo = 16 + gapH / 2;
    const hi = H - 16 - gapH / 2;
    // Keep consecutive gaps within reach of each other.
    let gapY = this.rng.range(lo, hi);
    if (prev) gapY = Math.max(prev.gapY - 28, Math.min(prev.gapY + 28, gapY));
    const drift = n > 14 && this.rng.next() < 0.35 ? this.rng.range(4, 9) : 0;
    this.pillars.push({ x: this.nextX, gapY, gapH, gem: this.rng.next() < 0.3, drift, phase: this.rng.range(0, 6) });
    this.nextX += SPACING;
  }

  gapCenter(p: Pillar) {
    return p.gapY + Math.sin(this.t * 1.6 + p.phase) * p.drift;
  }

  flap(): FlutterEvent[] {
    if (this.over) return [];
    this.started = true;
    this.vy = FLAP_V;
    return [{ kind: "flap" }];
  }

  step(dt: number): FlutterEvent[] {
    const ev: FlutterEvent[] = [];
    if (this.over) return ev;
    if (!this.started) {
      this.t += dt;
      this.y = H * 0.45 + Math.sin(this.t * 3) * 2.5;
      return ev;
    }
    this.t += dt;
    this.vy = Math.min(170, this.vy + GRAVITY * dt);
    this.y += this.vy * dt;
    const sp = speedAt(this.passed);
    for (const p of this.pillars) p.x -= sp * dt;
    this.nextX -= sp * dt;
    if (this.y - MR < 0) {
      this.y = MR;
      this.vy = Math.max(0, this.vy);
    }
    if (this.y + MR > H - 6) {
      this.over = true;
      ev.push({ kind: "crash", why: "floor" });
      return ev;
    }
    for (const p of this.pillars) {
      const gy = this.gapCenter(p);
      const top = gy - p.gapH / 2;
      const bot = gy + p.gapH / 2;
      // Circle vs the two pillar rectangles.
      for (const [y0, y1] of [[-50, top], [bot, H + 50]] as const) {
        const cx = Math.max(p.x, Math.min(MX, p.x + PILLAR_W));
        const cy = Math.max(y0, Math.min(this.y, y1));
        if (Math.hypot(MX - cx, this.y - cy) < MR - 0.4) {
          this.over = true;
          ev.push({ kind: "crash", why: "pillar" });
          return ev;
        }
      }
      if (p.gem && !p.gemTaken && Math.hypot(MX - (p.x + PILLAR_W / 2), this.y - gy) < MR + 3) {
        p.gemTaken = true;
        this.gems++;
        this.score += 25;
        ev.push({ kind: "gem", x: p.x + PILLAR_W / 2, y: gy });
      }
      if (!p.passed && p.x + PILLAR_W < MX - MR) {
        p.passed = true;
        this.passed++;
        const points = 10;
        this.score += points;
        ev.push({ kind: "pass", pillar: p, points });
      }
    }
    while (this.pillars.length && this.pillars[0]!.x < -PILLAR_W - 4) this.pillars.shift();
    while (this.pillars.length < 5) this.spawn();
    return ev;
  }
}
