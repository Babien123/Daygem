import { createRng } from "@/platform/rng";

/*
 * Orbit: your light circles a core on one of two lanes. Tap to hop between the
 * inner and outer lane. Dodge the blocks, collect the sparks. It speeds up.
 * The field is 100 x 100 with the core at the centre.
 */

export const CX = 50;
export const CY = 50;
export const LANES = [25, 37] as const;
/** angle between object slots, radians */
export const SLOT = 0.5;
export const HIT_ANGLE = 0.11;
export const SWITCH_S = 0.11;

export const omegaAt = (t: number) => Math.min(3.3, 1.5 + t * 0.045);

export interface Obj {
  slot: number;
  lane: 0 | 1;
  kind: "block" | "spark";
  taken?: boolean;
}

/** Objects for slots 0..count. Never both lanes blocked in the same slot, and never a forced switch two slots running. */
export function createObjects(seed: string, count = 1500): Obj[] {
  const rng = createRng(`orbit:${seed}`);
  const out: Obj[] = [];
  let lastBlock: { slot: number; lane: 0 | 1 } | null = null;
  for (let k = 4; k < count; k++) {
    const density = Math.min(0.62, 0.3 + k * 0.004);
    if (rng.next() < density) {
      let lane = rng.int(0, 1) as 0 | 1;
      // A block on the other lane right after one on this lane would need an instant hop: keep a gap.
      if (lastBlock && k - lastBlock.slot === 1 && lane !== lastBlock.lane) lane = lastBlock.lane;
      out.push({ slot: k, lane, kind: "block" });
      lastBlock = { slot: k, lane };
      if (rng.next() < 0.35) out.push({ slot: k, lane: (1 - lane) as 0 | 1, kind: "spark" });
    } else if (rng.next() < 0.4) out.push({ slot: k, lane: rng.int(0, 1) as 0 | 1, kind: "spark" });
  }
  return out;
}

export type OrbitEvent = { kind: "spark"; obj: Obj } | { kind: "crash"; obj: Obj } | { kind: "lap"; laps: number };

export class OrbitSim {
  t = 0;
  /** total angle travelled, radians */
  a = 0;
  lane: 0 | 1 = 0;
  /** 0..1 progress of a hop, 1 when settled */
  hop = 1;
  over = false;
  laps = 0;
  sparks = 0;
  constructor(readonly objs: Obj[]) {}

  /** Where the light is between the two lanes right now. */
  get radius() {
    const from = LANES[(1 - this.lane) as 0 | 1];
    const to = LANES[this.lane];
    const e = this.hop >= 1 ? 1 : 1 - (1 - this.hop) ** 2;
    return from + (to - from) * e;
  }
  /** The lane you count as being on for collisions (switches halfway through a hop). */
  get effectiveLane(): 0 | 1 {
    return this.hop >= 0.5 ? this.lane : ((1 - this.lane) as 0 | 1);
  }
  toggle() {
    if (this.over) return;
    this.lane = (1 - this.lane) as 0 | 1;
    this.hop = this.hop >= 1 ? 0 : 1 - this.hop;
  }
  step(dt: number): OrbitEvent[] {
    if (this.over) return [];
    const ev: OrbitEvent[] = [];
    this.t += dt;
    this.a += omegaAt(this.t) * dt;
    if (this.hop < 1) this.hop = Math.min(1, this.hop + dt / SWITCH_S);
    const lapsNow = Math.floor(this.a / (Math.PI * 2));
    if (lapsNow > this.laps) {
      this.laps = lapsNow;
      ev.push({ kind: "lap", laps: lapsNow });
    }
    const near = Math.floor(this.a / SLOT);
    for (const o of this.objs) {
      if (o.slot < near - 1) continue;
      if (o.slot > near + 1) break;
      if (o.taken || Math.abs(o.slot * SLOT - this.a) > HIT_ANGLE || o.lane !== this.effectiveLane) continue;
      if (o.kind === "spark") {
        o.taken = true;
        this.sparks++;
        ev.push({ kind: "spark", obj: o });
      } else {
        this.over = true;
        ev.push({ kind: "crash", obj: o });
        break;
      }
    }
    return ev;
  }
}

export const SPARK_POINTS = 10;
export const LAP_POINTS = 25;
export const scoreOrbit = (sparks: number, laps: number) => sparks * SPARK_POINTS + laps * LAP_POINTS;
