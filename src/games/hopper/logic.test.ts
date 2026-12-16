import { describe, expect, it } from "vitest";
import { createCourse, HopperSim, PX, scoreHopper, SIZE, speedAt } from "./logic";

describe("hopper", () => {
  it("builds a course of platforms with gaps, spikes and coins", () => {
    const c = createCourse("x");
    expect(createCourse("x").platforms).toEqual(c.platforms);
    expect(c.platforms[0]!.x0).toBe(0);
    for (let i = 1; i < c.platforms.length; i++) expect(c.platforms[i]!.x0).toBeGreaterThan(c.platforms[i - 1]!.x1);
    for (const s of c.spikes) expect(c.platforms.some((p) => s.x >= p.x0 + 20 && s.x + s.w <= p.x1 - 20)).toBe(true);
    expect(c.coins.length).toBeGreaterThan(50);
  });
  it("falls into the first gap if you never jump", () => {
    const sim = new HopperSim(createCourse("idle"));
    for (let i = 0; i < 60 * 30 && !sim.over; i++) sim.step(1 / 60);
    expect(sim.over).toBe(true);
    expect(sim.t).toBeLessThan(10);
  });
  it("a player who jumps at the edges and over spikes runs a long way", () => {
    for (const seed of ["a", "b", "c"]) {
      const course = createCourse(seed);
      const sim = new HopperSim(course);
      for (let i = 0; i < 60 * 60 && !sim.over; i++) {
        const lead = speedAt(sim.t) * 0.1;
        const front = sim.x + SIZE;
        const p = sim.platformUnder(sim.x, front);
        const edgeSoon = p && p.x1 - front < lead && p.x1 - front > 0;
        const spikeSoon = course.spikes.some((s) => s.x - front > 0 && s.x - front < lead * 0.9);
        if (sim.grounded && (edgeSoon || spikeSoon)) sim.jump();
        // Falling with nothing below: use the second jump.
        else if (!sim.grounded && sim.vy > 0 && sim.y > 58 && sim.jumps < 2 && !sim.platformUnder(sim.x, front)) sim.jump();
        sim.step(1 / 60);
      }
      expect(sim.t).toBeGreaterThan(45);
    }
    expect(PX).toBeGreaterThan(0);
  });
  it("double jump only once in the air", () => {
    const sim = new HopperSim(createCourse("j"));
    expect(sim.jump()).toEqual([{ kind: "jump", double: false }]);
    sim.step(0.05);
    expect(sim.jump()).toEqual([{ kind: "jump", double: true }]);
    expect(sim.jump()).toEqual([]);
  });
  it("scores distance and coins", () => {
    expect(scoreHopper(1234, 3)).toBe(153);
  });
});
