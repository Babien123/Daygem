import { describe, expect, it } from "vitest";
import { FlutterSim, H, MX } from "./logic";

describe("flutter", () => {
  it("hovers until the first flap, then falls to the floor without flaps", () => {
    const sim = new FlutterSim("a");
    for (let i = 0; i < 120; i++) sim.step(1 / 60);
    expect(sim.over).toBe(false);
    sim.flap();
    for (let i = 0; i < 60 * 5 && !sim.over; i++) sim.step(1 / 60);
    expect(sim.over).toBe(true);
  });

  it("a bot that flaps to stay at the gap centre passes many pillars", () => {
    const sim = new FlutterSim("b");
    sim.flap();
    for (let i = 0; i < 60 * 60 && !sim.over; i++) {
      const next = sim.pillars.find((p) => p.x + 13 > MX - 4)!;
      const target = sim.gapCenter(next) + 4;
      if (sim.y > target && sim.vy > -10) sim.flap();
      sim.step(1 / 60);
    }
    expect(sim.passed).toBeGreaterThan(20);
    expect(sim.score).toBeGreaterThanOrEqual(sim.passed * 10);
  });

  it("gaps stay inside the field", () => {
    const sim = new FlutterSim("c");
    for (const p of sim.pillars) {
      expect(p.gapY - p.gapH / 2).toBeGreaterThan(0);
      expect(p.gapY + p.gapH / 2).toBeLessThan(H);
    }
  });
});
