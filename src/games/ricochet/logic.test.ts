import { describe, expect, it } from "vitest";
import { BRICK_W, createLevel, LIVES, RicochetSim, W } from "./logic";

describe("ricochet", () => {
  it("levels are mirror-symmetric and inside the field", () => {
    for (let lv = 1; lv <= 8; lv++) {
      const bricks = createLevel("s", lv);
      expect(bricks.length).toBeGreaterThan(8);
      for (const b of bricks) {
        expect(b.x).toBeGreaterThanOrEqual(0);
        expect(b.x + BRICK_W).toBeLessThanOrEqual(W);
        const mirror = bricks.find((o) => Math.abs(o.x - (W - b.x - BRICK_W)) < 0.01 && o.y === b.y);
        expect(mirror?.kind).toBe(b.kind);
      }
    }
  });

  it("a paddle that tracks the ball clears levels and keeps its balls", () => {
    const sim = new RicochetSim("a");
    let levels = 0;
    for (let i = 0; i < 60 * 300 && !sim.over; i++) {
      const b = sim.balls.reduce((lo, x) => (!lo || x.y > lo.y ? x : lo), sim.balls[0]);
      if (b) sim.movePaddle(b.x + (i % 7) - 3);
      for (const e of sim.step(1 / 60)) if (e.kind === "level") levels++;
    }
    expect(levels).toBeGreaterThanOrEqual(1);
    expect(sim.score).toBeGreaterThan(500);
  });

  it("a still paddle loses all balls and ends", () => {
    const sim = new RicochetSim("b");
    sim.movePaddle(0);
    for (let i = 0; i < 60 * 200 && !sim.over; i++) {
      sim.step(1 / 60);
      sim.movePaddle(0);
    }
    expect(sim.over).toBe(true);
    expect(sim.lives).toBe(0);
    expect(LIVES).toBe(3);
  });
});
