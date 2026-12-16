import { describe, expect, it } from "vitest";
import { createGates, DriftSim, gapFor, ORB_R, speedAt } from "./logic";

describe("drift", () => {
  it("makes deterministic gates that narrow but stay passable", () => {
    const g = createGates("x");
    expect(g).toEqual(createGates("x"));
    for (const x of g) {
      expect(x.cx - x.gap / 2).toBeGreaterThan(0);
      expect(x.cx + x.gap / 2).toBeLessThan(100);
      expect(x.gap).toBeGreaterThan(ORB_R * 4);
    }
    expect(gapFor(100)).toBeLessThan(gapFor(0));
    expect(speedAt(1000)).toBe(78);
  });

  it("a perfect pilot threads 120 gates; a still one crashes", () => {
    for (const seed of ["a", "b", "c"]) {
      const sim = new DriftSim(createGates(seed));
      let passed = 0;
      for (let i = 0; i < 60 * 600 && !sim.over && passed < 120; i++) {
        sim.target = sim.gates[sim.next]!.cx;
        for (const e of sim.step(1 / 60)) if (e.kind === "pass") passed++;
      }
      expect(sim.over).toBe(false);
      expect(passed).toBe(120);
    }
    const still = new DriftSim(createGates("a"));
    still.target = 1;
    let crashed = false;
    for (let i = 0; i < 60 * 60 && !crashed; i++) crashed = still.step(1 / 60).some((e) => e.kind === "crash");
    expect(crashed).toBe(true);
  });
});
