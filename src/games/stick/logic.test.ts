import { describe, expect, it } from "vitest";
import { angDist, createStage, LIVES, StickSim } from "./logic";

const run = (sim: StickSim, smart: boolean, maxSec = 120) => {
  let cool = 0;
  for (let t = 0; t < maxSec && !sim.over; t += 1 / 60) {
    cool -= 1 / 60;
    if (cool <= 0 && sim.flying.length === 0 && (!smart || sim.safeNow())) {
      if (sim.throwPin()) cool = smart ? 0.25 : 0.12;
    }
    sim.step(1 / 60);
  }
  return sim;
};

describe("stick", () => {
  it("stages are seeded and get harder", () => {
    expect(createStage("x", 3)).toEqual(createStage("x", 3));
    expect(createStage("x", 1).blockers).toHaveLength(0);
    expect(createStage("x", 5).boss).toBe(true);
    expect(createStage("x", 12).pins).toBeGreaterThan(createStage("x", 1).pins);
  });

  it("blockers and gems keep their distance", () => {
    for (let n = 1; n < 30; n++) {
      const s = createStage("d", n);
      for (const g of s.gems) for (const b of s.blockers) expect(angDist(g, b)).toBeGreaterThan(0.5);
    }
  });

  it("a careful bot clears stages; a spammer loses its lives", () => {
    const careful = run(new StickSim("2026-12-19"), true, 60);
    expect(careful.stage.n).toBeGreaterThanOrEqual(4);
    const spam = run(new StickSim("2026-12-19"), false, 120);
    expect(spam.over).toBe(true);
    expect(spam.lives).toBe(0);
    expect(careful.score).toBeGreaterThan(spam.score);
  });

  it("a clash costs a life and the pin does not stick", () => {
    const sim = new StickSim("c");
    sim.stuck = [Math.PI / 2];
    sim.angle = 0;
    sim.stage = { ...sim.stage, spin: "steady", speed: 0 };
    sim.throwPin();
    sim.step(0.2);
    expect(sim.lives).toBe(LIVES - 1);
    expect(sim.stuck).toHaveLength(1);
  });
});
