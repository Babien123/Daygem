import { createRng } from "@/platform/rng";

/*
 * Grapple: climb a dark crystal shaft by swinging. Hold to fire a tether at the
 * nearest crystal anchor above you; it reels you in and you swing. Let go to
 * fling yourself up to the next one. The shaft floor slowly rises behind you, so
 * keep climbing. Fall off the bottom and you lose one of three lives.
 * Brittle anchors crack a second after you grab them; drifting anchors sway.
 * Height scores, gems score extra. The shaft follows the day's seed.
 */

export const W = 100;
export const H = 140;
export const G = 150;
export const RANGE = 52;
export const PULL = 230;
export const SNAP = 4.5;
export const MAXV = 165;
export const PR = 2.6;
export const LIVES = 3;
export const BRITTLE_T = 0.7;
export const START_Y = 118;

export type AnchorKind = "plain" | "brittle" | "drift";
export interface Anchor {
  x: number;
  y: number;
  kind: AnchorKind;
  /** Drift: sway amplitude and phase. */
  amp: number;
  phase: number;
}
export interface Gem {
  x: number;
  y: number;
  gold: boolean;
}
export interface Spike {
  x: number;
  y: number;
  r: number;
}
export interface Shaft {
  anchors: Anchor[];
  gems: Gem[];
  spikes: Spike[];
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** The whole shaft for the day: anchors going up (y decreasing), gems and red shard clusters. */
export function createShaft(seed: string): Shaft {
  const r = createRng(`grapple:${seed}`);
  const anchors: Anchor[] = [{ x: 26, y: 84, kind: "plain", amp: 0, phase: 0 }];
  const gems: Gem[] = [];
  const spikes: Spike[] = [];
  let x = 26;
  let y = 84;
  while (y > -9000) {
    const h = START_Y - y;
    const step = r.range(20, 25 + Math.min(7, h / 400));
    const dx = r.range(16, 30 + Math.min(14, h / 300)) * (r.next() < 0.5 ? -1 : 1);
    let nx = x + dx;
    if (nx < 14 || nx > 86) nx = x - dx;
    nx = clamp(nx, 14, 86);
    // Never further than a comfortable tether from the last crystal.
    const maxDx = Math.sqrt(Math.max(0, (RANGE - 6) ** 2 - step * step));
    nx = clamp(nx, x - maxDx, x + maxDx);
    const ny = y - step;
    const roll = r.next();
    const kind: AnchorKind = h > 500 && roll < Math.min(0.3, (h - 500) / 3000) ? "brittle" : h > 1100 && roll > 1 - Math.min(0.3, (h - 1100) / 3000) ? "drift" : "plain";
    anchors.push({ x: nx, y: ny, kind, amp: kind === "drift" ? r.range(8, 14) : 0, phase: r.range(0, Math.PI * 2) });
    // A gem on the arc between the two anchors, sometimes a little off it.
    if (r.next() < 0.7) {
      gems.push({ x: clamp((x + nx) / 2 + r.range(-10, 10), 8, 92), y: (y + ny) / 2 + r.range(-6, 4), gold: r.next() < 0.15 });
    }
    // Shard clusters to the side of the line, never on it.
    if (h > 350 && r.next() < Math.min(0.45, (h - 350) / 2000)) {
      const mx = (x + nx) / 2;
      const side = mx < 50 ? 1 : -1;
      spikes.push({ x: clamp(mx + side * r.range(22, 32), 6, 94), y: (y + ny) / 2 + r.range(-4, 4), r: r.range(3, 4.2) });
    }
    x = nx;
    y = ny;
  }
  // Keep shards off anchors and gems.
  const safe = spikes.filter((s) => anchors.every((a) => Math.hypot(a.x - s.x, a.y - s.y) > 13) && gems.every((g) => Math.hypot(g.x - s.x, g.y - s.y) > 9));
  gems.sort((a, b) => b.y - a.y);
  return { anchors, gems, spikes: safe };
}

export function anchorPos(a: Anchor, t: number) {
  return a.kind === "drift" ? { x: clamp(a.x + Math.sin(t * 1.3 + a.phase) * a.amp, 8, 92), y: a.y } : { x: a.x, y: a.y };
}

export type GrappleEvent =
  | { kind: "attach"; x: number; y: number }
  | { kind: "release" }
  | { kind: "snap"; x: number; y: number }
  | { kind: "crack"; x: number; y: number }
  | { kind: "gem"; x: number; y: number; gold: boolean; points: number }
  | { kind: "spike"; x: number; y: number }
  | { kind: "fall" }
  | { kind: "bounce"; x: number; y: number }
  | { kind: "over" };

export class GrappleSim {
  shaft: Shaft;
  x = 50;
  y = START_Y - PR;
  vx = 0;
  vy = 0;
  rope: number | null = null;
  len = 0;
  holding = false;
  /** The tether snapped off at its crystal: let go before the next grab. */
  spent = false;
  t = 0;
  camY = 0;
  lives = LIVES;
  best = 0;
  gemScore = 0;
  gemsTaken = 0;
  over = false;
  /** Waiting for the first press (start and after a fall). */
  frozen = true;
  started = false;
  invuln = 0;
  climbT = 0;
  taken: Set<number> = new Set();
  broken: Set<number> = new Set();
  crack = 0;
  /** Platform at the bottom of the shaft (gone once you fall the first time). */
  floor = true;

  constructor(seed: string) {
    this.shaft = createShaft(seed);
  }

  get height() {
    return Math.max(0, Math.round(START_Y - PR - this.y));
  }
  get score() {
    return Math.floor(this.best / 3) + this.gemScore;
  }
  /** How fast the bottom of the screen climbs (world units per second). */
  get rise() {
    return this.started ? clamp((this.climbT - 4) * 0.11, 0, 10) : 0;
  }

  /** The anchor a press would grab now, or -1. */
  target(): number {
    let best = -1;
    let bestS = Infinity;
    const lo = Math.max(0, this.nearIndex() - 4);
    for (let i = lo; i < Math.min(this.shaft.anchors.length, lo + 14); i++) {
      if (this.broken.has(i)) continue;
      const a = anchorPos(this.shaft.anchors[i]!, this.t);
      if (a.y > this.y + 4) continue;
      const d = Math.hypot(a.x - this.x, a.y - this.y);
      if (d > RANGE || d < 3) continue;
      const s = d - (this.y - a.y) * 0.35;
      if (s < bestS) {
        bestS = s;
        best = i;
      }
    }
    return best;
  }

  private nearIndex() {
    // Anchors are sorted by height; binary search the first one at or above the player.
    const as = this.shaft.anchors;
    let lo = 0;
    let hi = as.length - 1;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (as[m]!.y > this.y) lo = m + 1;
      else hi = m;
    }
    return lo;
  }

  press(ev: GrappleEvent[] = []) {
    if (this.over) return ev;
    this.holding = true;
    if (this.frozen) {
      this.frozen = false;
      this.started = true;
    }
    this.tryAttach(ev);
    return ev;
  }

  releaseHold(ev: GrappleEvent[] = []) {
    this.holding = false;
    this.spent = false;
    if (this.rope !== null) {
      this.rope = null;
      ev.push({ kind: "release" });
    }
    return ev;
  }

  private tryAttach(ev: GrappleEvent[]) {
    if (this.rope !== null || this.spent) return;
    const i = this.target();
    if (i < 0) return;
    const a = anchorPos(this.shaft.anchors[i]!, this.t);
    this.rope = i;
    this.len = Math.hypot(a.x - this.x, a.y - this.y);
    this.crack = 0;
    ev.push({ kind: "attach", x: a.x, y: a.y });
  }

  step(dt: number): GrappleEvent[] {
    const ev: GrappleEvent[] = [];
    if (this.over || this.frozen) return ev;
    const n = Math.max(1, Math.ceil(dt / (1 / 240)));
    const h = dt / n;
    for (let k = 0; k < n && !this.over && !this.frozen; k++) this.sub(h, ev);
    return ev;
  }

  private sub(h: number, ev: GrappleEvent[]) {
    this.t += h;
    this.climbT += h;
    this.invuln = Math.max(0, this.invuln - h);
    if (this.holding && this.rope === null) this.tryAttach(ev);
    this.vy += G * h;
    this.vx *= 1 - 0.04 * h;
    this.x += this.vx * h;
    this.y += this.vy * h;
    if (this.rope !== null) {
      const an = this.shaft.anchors[this.rope]!;
      const a = anchorPos(an, this.t);
      const dx = a.x - this.x;
      const dy = a.y - this.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < SNAP) {
        // Reached the crystal: the tether lets go and you fly on.
        this.rope = null;
        this.spent = true;
        ev.push({ kind: "snap", x: a.x, y: a.y });
      } else {
        const nx = dx / d;
        const ny = dy / d;
        this.vx += nx * PULL * h;
        this.vy += ny * PULL * h;
        // A winch: the tether only ever gets shorter.
        this.len = Math.min(this.len, d);
        const vr = this.vx * nx + this.vy * ny;
        if (d >= this.len - 0.01 && vr < 0) {
          this.vx -= vr * nx;
          this.vy -= vr * ny;
        }
        if (an.kind === "brittle") {
          this.crack += h;
          if (this.crack >= BRITTLE_T) {
            this.broken.add(this.rope);
            this.rope = null;
            ev.push({ kind: "crack", x: a.x, y: a.y });
          }
        }
      }
    }
    const sp = Math.hypot(this.vx, this.vy);
    if (sp > MAXV) {
      this.vx *= MAXV / sp;
      this.vy *= MAXV / sp;
    }
    if (this.x < PR) {
      this.x = PR;
      if (this.vx < -20) ev.push({ kind: "bounce", x: this.x, y: this.y });
      this.vx = Math.abs(this.vx) * 0.6;
    } else if (this.x > W - PR) {
      this.x = W - PR;
      if (this.vx > 20) ev.push({ kind: "bounce", x: this.x, y: this.y });
      this.vx = -Math.abs(this.vx) * 0.6;
    }
    if (this.floor && this.y > START_Y - PR && this.vy > 0) {
      this.y = START_Y - PR;
      this.vy = 0;
      this.vx *= 0.8;
    }
    this.best = Math.max(this.best, START_Y - PR - this.y);
    // Gems and shards near the player.
    const gems = this.shaft.gems;
    for (let i = 0; i < gems.length; i++) {
      const g = gems[i]!;
      if (g.y > this.y + 8) continue;
      if (g.y < this.y - 8) break;
      if (this.taken.has(i)) continue;
      if (Math.hypot(g.x - this.x, g.y - this.y) < 5.2) {
        this.taken.add(i);
        const points = g.gold ? 40 : 15;
        this.gemScore += points;
        this.gemsTaken++;
        ev.push({ kind: "gem", x: g.x, y: g.y, gold: g.gold, points });
      }
    }
    if (this.invuln <= 0) {
      for (const s of this.shaft.spikes) {
        if (Math.abs(s.y - this.y) > 8) continue;
        if (Math.hypot(s.x - this.x, s.y - this.y) < s.r + PR - 0.6) {
          ev.push({ kind: "spike", x: s.x, y: s.y });
          this.loseLife(ev, true);
          return;
        }
      }
    }
    // Camera: follows you up, never down, and creeps up on its own.
    const want = this.y - H * 0.58;
    if (want < this.camY) this.camY += (want - this.camY) * Math.min(1, h * 5);
    this.camY -= this.rise * h;
    if (this.y > this.camY + H + 8) {
      ev.push({ kind: "fall" });
      this.loseLife(ev, false);
    }
  }

  private loseLife(ev: GrappleEvent[], spike: boolean) {
    this.lives--;
    this.rope = null;
    this.floor = false;
    if (this.lives <= 0) {
      this.over = true;
      ev.push({ kind: "over" });
      return;
    }
    // Respawn hanging under an anchor in the upper middle of the screen, frozen until the next press.
    const midY = spike ? this.y - 20 : this.camY + H * 0.4;
    let bestI = 0;
    let bestD = Infinity;
    this.shaft.anchors.forEach((a, i) => {
      if (this.broken.has(i)) return;
      const d = Math.abs(a.y - midY) + Math.abs(a.x - 50) * 0.2;
      if (d < bestD) {
        bestD = d;
        bestI = i;
      }
    });
    const a = anchorPos(this.shaft.anchors[bestI]!, this.t);
    const side = a.x < 50 ? 1 : -1;
    this.x = a.x + side * 13;
    this.y = a.y + 9;
    this.vx = 0;
    this.vy = 0;
    this.camY = Math.min(this.camY, this.y - H * 0.6);
    this.camY = Math.max(this.camY, this.y - H * 0.75);
    this.frozen = true;
    this.holding = false;
    this.invuln = 1.5;
    this.climbT = Math.max(0, this.climbT - 6);
  }
}

/**
 * A simple pilot for tests and the e2e bot: grab when you're coming down,
 * let go when the swing is carrying you up and forward. Returns whether to hold.
 */
export function pilot(sim: GrappleSim): boolean {
  if (sim.over) return false;
  if (sim.frozen) return true;
  if (sim.spent) return false;
  if (sim.rope === null) return sim.vy > -35 && sim.target() >= 0;
  if (sim.shaft.anchors[sim.rope]!.kind === "brittle" && sim.crack > BRITTLE_T - 0.1) return false;
  return true;
}
