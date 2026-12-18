import { createRng, type Rng } from "@/platform/rng";

/*
 * Stick: a gem wheel spins at the top. Tap to throw a crystal pin up into it.
 * Pins stick where they land; a pin that hits another pin bounces off and
 * costs a life. Stick every pin of the stage to shatter the wheel. Rim gems
 * are worth extra. Every fifth wheel is a boss with a nastier spin.
 * Stages (pins, blockers, gems, spin pattern) follow the day's seed.
 */

export const W = 100;
export const H = 140;
export const CX = 50;
export const CY = 46;
export const R = 17;
export const PIN_LEN = 13;
export const THROW_Y = 128;
export const FLIGHT = 0.11;
export const GAP = 0.2;
export const GEM_HIT = 0.16;
export const LIVES = 3;
/** World angle where pins arrive (straight below the centre, y grows down). */
export const ENTRY = Math.PI / 2;

export type Spin = "steady" | "wobble" | "stopgo" | "flip" | "boss";

export interface Stage {
  n: number;
  pins: number;
  blockers: number[];
  gems: number[];
  spin: Spin;
  speed: number;
  boss: boolean;
}

export type StickEvent =
  | { kind: "stick"; angle: number; left: number }
  | { kind: "gem"; angle: number }
  | { kind: "clash"; angle: number }
  | { kind: "clear"; stage: number; bonus: number }
  | { kind: "over" };

const wrap = (a: number) => {
  const t = Math.PI * 2;
  return ((a % t) + t) % t;
};
export const angDist = (a: number, b: number) => {
  const d = Math.abs(wrap(a) - wrap(b));
  return Math.min(d, Math.PI * 2 - d);
};

export function createStage(seed: string, n: number): Stage {
  const r: Rng = createRng(`stick:${seed}:${n}`);
  const boss = n % 5 === 0;
  const pins = boss ? 8 + Math.min(4, Math.floor(n / 5)) : 5 + Math.min(5, Math.floor((n + 1) / 2));
  const nb = n === 1 ? 0 : Math.min(4, r.int(1, 1 + Math.floor(n / 3)));
  const blockers: number[] = [];
  for (let i = 0; i < 40 && blockers.length < nb; i++) {
    const a = r.range(0, Math.PI * 2);
    if (blockers.every((b) => angDist(a, b) > 0.7)) blockers.push(a);
  }
  const gems: number[] = [];
  const ng = r.int(1, boss ? 4 : 2);
  for (let i = 0; i < 40 && gems.length < ng; i++) {
    const a = r.range(0, Math.PI * 2);
    if (blockers.every((b) => angDist(a, b) > 0.5) && gems.every((g) => angDist(a, g) > 0.5)) gems.push(a);
  }
  const pool: Spin[] = n <= 2 ? ["steady"] : n <= 4 ? ["steady", "wobble"] : ["wobble", "stopgo", "flip", "steady"];
  const spin: Spin = boss ? "boss" : r.pick(pool);
  const dir = r.next() < 0.5 ? 1 : -1;
  return { n, pins, blockers, gems, spin, boss, speed: dir * (1.5 + Math.min(1.6, n * 0.09) + r.range(0, 0.3)) };
}

/** Angular speed of the wheel at time t (seconds into the stage). */
export function spinSpeed(s: Stage, t: number) {
  const v = s.speed;
  switch (s.spin) {
    case "steady":
      return v;
    case "wobble":
      return v * (1 + 0.65 * Math.sin(t * 1.9));
    case "stopgo":
      return v * 1.5 * Math.max(0, Math.sin(t * 2.4));
    case "flip":
      return v * 1.2 * (Math.floor(t / 1.6) % 2 ? -1 : 1);
    case "boss":
      return v * (1.2 * Math.sin(t * 1.3) + 0.5 * Math.sin(t * 3.7 + 1));
  }
}

export interface Flying {
  id: number;
  t: number;
}

export class StickSim {
  stage: Stage;
  /** Pin angles in wheel space. */
  stuck: number[] = [];
  gems: number[] = [];
  left = 0;
  angle = 0;
  t = 0;
  lives = LIVES;
  score = 0;
  thrown = 0;
  over = false;
  clearing = 0;
  flying: Flying[] = [];
  private ids = 0;

  constructor(private seed: string) {
    this.stage = createStage(seed, 1);
    this.load();
  }

  private load() {
    this.stuck = [...this.stage.blockers];
    this.gems = [...this.stage.gems];
    this.left = this.stage.pins;
    this.t = 0;
    this.flying = [];
  }

  throwPin(): boolean {
    if (this.over || this.clearing > 0) return false;
    if (this.left - this.flying.length <= 0) return false;
    this.flying.push({ id: ++this.ids, t: 0 });
    this.thrown++;
    return true;
  }

  step(dt: number): StickEvent[] {
    const ev: StickEvent[] = [];
    if (this.over) return ev;
    if (this.clearing > 0) {
      this.clearing -= dt;
      if (this.clearing <= 0) {
        this.clearing = 0;
        this.stage = createStage(this.seed, this.stage.n + 1);
        this.load();
        this.angle = 0;
      }
      return ev;
    }
    // Small sub-steps so a fast wheel can't skip past a gap.
    const n = Math.max(1, Math.ceil(dt / 0.005));
    const h = dt / n;
    for (let k = 0; k < n && !this.over && !this.clearing; k++) {
      this.t += h;
      this.angle = wrap(this.angle + spinSpeed(this.stage, this.t) * h);
      for (let i = 0; i < this.flying.length; i++) {
        const f = this.flying[i]!;
        f.t += h;
        if (f.t < FLIGHT) continue;
        this.flying.splice(i--, 1);
        this.land(ev);
        if (this.over || this.clearing) break;
      }
    }
    return ev;
  }

  private land(ev: StickEvent[]) {
    const local = wrap(ENTRY - this.angle);
    if (this.stuck.some((p) => angDist(p, local) < GAP)) {
      this.lives--;
      ev.push({ kind: "clash", angle: local });
      if (this.lives <= 0) {
        this.over = true;
        this.flying = [];
        ev.push({ kind: "over" });
      }
      return;
    }
    this.stuck.push(local);
    this.left--;
    this.score += 10;
    const g = this.gems.findIndex((a) => angDist(a, local) < GEM_HIT);
    if (g >= 0) {
      this.gems.splice(g, 1);
      this.score += 25;
      ev.push({ kind: "gem", angle: local });
    }
    ev.push({ kind: "stick", angle: local, left: this.left });
    if (this.left <= 0) {
      const bonus = 50 + 10 * this.stage.n + (this.stage.boss ? 100 : 0);
      this.score += bonus;
      this.clearing = 1.3;
      this.flying = [];
      ev.push({ kind: "clear", stage: this.stage.n, bonus });
    }
  }

  /** Would a pin thrown now land safely (ignoring pins already in the air)? For tests and bots. */
  safeNow(): boolean {
    let a = this.angle;
    let t = this.t;
    for (let x = 0; x < FLIGHT; x += 0.005) {
      t += 0.005;
      a += spinSpeed(this.stage, t) * 0.005;
    }
    const local = wrap(ENTRY - a);
    return !this.stuck.some((p) => angDist(p, local) < GAP + 0.04);
  }
}
