import { describe, expect, it } from "vitest";
import { gemPoints, LIVES, MAX_SPEED, RicochetSim } from "./logic";

describe("ricochet", () => {
  it("a paddle that tracks the ball never loses it and keeps collecting gems", () => {
    const sim = new RicochetSim("a");
    let gems = 0;
    for (let i = 0; i < 60 * 240; i++) {
      // Aim a little to the gem's side so the ball is steered toward it.
      sim.movePaddle(sim.bx + (sim.bx > sim.gem.x ? 4 : -4));
      for (const e of sim.step(1 / 60)) if (e.kind === "gem") gems++;
    }
    expect(sim.lives).toBe(LIVES);
    expect(gems).toBeGreaterThan(5);
    expect(sim.speed).toBeLessThanOrEqual(MAX_SPEED);
  });

  it("a still paddle loses all balls and ends", () => {
    const sim = new RicochetSim("b");
    sim.movePaddle(0);
    const before = sim.paddle;
    for (let i = 0; i < 60 * 120 && !sim.over; i++) {
      sim.step(1 / 60);
      sim.paddle = before;
    }
    expect(sim.over).toBe(true);
    expect(sim.lives).toBe(0);
  });

  it("streaks pay more", () => {
    expect(gemPoints(0)).toBe(50);
    expect(gemPoints(3)).toBe(80);
    expect(gemPoints(100)).toBe(250);
  });
});
