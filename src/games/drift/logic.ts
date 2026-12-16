import { createRng } from "@/platform/rng";

/**
 * Drift: steer a light through gates that fall faster and narrower. Touch one and it's over.
 * The field is 100 units wide and 150 tall; gates fall from the top.
 */

export const W = 100;
export const H = 150;
export const ORB_Y = 126;
export const ORB_R = 3.2;
export const GATE_H = 4.5;
/** distance between gates, in field units */
export const SPACING = 46;
/** how fast the light can slide sideways, units/s */
export const ORB_SPEED = 170;

export interface Gate {
  index: number;
  /** centre of the gap */
  cx: number;
  /** gap width */
  gap: number;
}

export function gapFor(i: number): number {
  return Math.max(17, 36 - i * 0.45);
}

export function createGates(seed: string, count = 600): Gate[] {
  const rng = createRng(`drift:${seed}`);
  const gates: Gate[] = [];
  let cx = 50;
  for (let index = 0; index < count; index++) {
    const gap = gapFor(index);
    // Each gate moves the gap sideways; later gates swing further, but always reachable in time.
    const swing = Math.min(46, 16 + index * 0.7);
    const lo = Math.max(gap / 2 + 2, cx - swing);
    const hi = Math.min(W - gap / 2 - 2, cx + swing);
    cx = rng.range(lo, hi);
    gates.push({ index, cx, gap });
  }
  return gates;
}

/** fall speed in units/s after `t` seconds */
export const speedAt = (t: number) => Math.min(78, 30 + t * 1.25);

export type DriftEvent = { kind: "pass"; gate: Gate; clean: boolean; points: number } | { kind: "crash"; gate: Gate };

/** The simulation, separate from drawing so it can be tested. */
export class DriftSim {
  x = W / 2;
  target = W / 2;
  t = 0;
  /** distance fallen so far; gate i sits at y = fallen - i * SPACING - 20 */
  fallen = 0;
  next = 0;
  over = false;
  constructor(readonly gates: readonly Gate[]) {}

  gateY(i: number) {
    return this.fallen - i * SPACING - 20;
  }

  step(dt: number): DriftEvent[] {
    if (this.over) return [];
    const events: DriftEvent[] = [];
    this.t += dt;
    const d = this.target - this.x;
    const max = ORB_SPEED * dt;
    this.x += Math.max(-max, Math.min(max, d));
    this.x = Math.max(ORB_R, Math.min(W - ORB_R, this.x));
    this.fallen += speedAt(this.t) * dt;
    const g = this.gates[this.next];
    if (!g) return events;
    const y = this.gateY(this.next);
    if (y + GATE_H >= ORB_Y - ORB_R && y <= ORB_Y + ORB_R) {
      const left = g.cx - g.gap / 2;
      const right = g.cx + g.gap / 2;
      if (this.x - ORB_R < left || this.x + ORB_R > right) {
        this.over = true;
        events.push({ kind: "crash", gate: g });
      }
    } else if (y > ORB_Y + ORB_R) {
      const clean = Math.abs(this.x - g.cx) <= g.gap * 0.15;
      events.push({ kind: "pass", gate: g, clean, points: clean ? 20 : 10 });
      this.next++;
    }
    return events;
  }
}
