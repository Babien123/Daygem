import { describe, expect, it } from "vitest";
import { createCourse, HopperSim, PX, scoreHopper, SIZE, speedAt } from "./logic";

describe("hopper", () => {
  it("the same seed gives the same course, ground steps stay jumpable", () => {
    expect(createCourse("a")).toEqual(createCourse("a"));
    const c = createCourse("b");
    const ground = c.platforms.filter((p) => !p.ledge);
    for (let i = 1; i < ground.length; i++) {
      expect(ground[i - 1]!.top - ground[i]!.top).toBeLessThanOrEqual(12.01);
      expect(ground[i]!.x0 - ground[i - 1]!.x1).toBeLessThan(140);
    }
  });

  it("standing still on the first platform, nothing happens; running off with no jumps ends the run", () => {
    const sim = new HopperSim(createCourse("c"));
    let crash = "";
    for (let i = 0; i < 60 * 20 && !sim.over; i++) for (const e of sim.step(1 / 60)) if (e.kind === "crash") crash = e.why;
    expect(sim.over).toBe(true);
    expect(["gap", "wall", "spike", "saw"]).toContain(crash);
  });

  it("a simple bot that jumps at edges, walls and hazards gets far", () => {
    let best = 0;
    for (const seed of ["d", "e", "f"]) {
      const sim = new HopperSim(createCourse(seed));
      for (let i = 0; i < 60 * 40 && !sim.over; i++) {
        const look = sim.x + SIZE + speedAt(sim.t) * 0.22;
        const feet = sim.y + SIZE;
        const sup = sim.support(look, look + 1, feet);
        const hazard = sim.course.spikes.some((s) => s.x > sim.x && s.x < look + 4) || sim.course.saws.some((s) => s.x > sim.x && s.x - s.r < look + 6);
        const wall = sim.course.platforms.some((p) => !p.ledge && p.x0 > sim.x + SIZE && p.x0 < look + 4 && p.top < feet - 1);
        if (sim.grounded && (!sup || hazard || wall)) sim.press();
        else if (!sim.grounded && sim.jumps === 1 && sim.vy > 40 && !sim.support(sim.x, sim.x + SIZE + 30, feet)) sim.press();
        sim.step(1 / 60);
        if (!sim.grounded && sim.vy > 0) sim.release();
      }
      best = Math.max(best, sim.d);
    }
    expect(best).toBeGreaterThan(1500);
    expect(PX).toBe(34);
  });

  it("scores distance, coins, gems and close shaves", () => {
    expect(scoreHopper(1234, 3, 1, 2)).toBe(123 + 30 + 50 + 10);
  });
});
