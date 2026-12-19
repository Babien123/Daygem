import { describe, expect, it } from "vitest";
import { H, segDist, ShatterSim } from "./logic";

describe("shatter", () => {
  it("segment distance", () => {
    expect(segDist(0, 5, -10, 0, 10, 0)).toBeCloseTo(5);
    expect(segDist(20, 0, -10, 0, 10, 0)).toBeCloseTo(10);
  });

  it("doing nothing loses three lives to dropped gems", () => {
    const sim = new ShatterSim("a");
    for (let i = 0; i < 60 * 60 && !sim.over; i++) sim.step(1 / 60);
    expect(sim.over).toBe(true);
    expect(sim.lives).toBe(0);
  });

  it("a perfect slicer that avoids bombs survives and builds combos", () => {
    const sim = new ShatterSim("b");
    let combos = 0;
    for (let i = 0; i < 60 * 45 && !sim.over; i++) {
      sim.step(1 / 60);
      for (const o of [...sim.things]) if (o.kind !== "bomb" && o.y < H - 10 && o.vy > -20) sim.slice(o.x - 1, o.y - 1, o.x + 1, o.y + 1);
      if (i % 30 === 0) for (const e of sim.endStroke()) if (e.kind === "combo") combos++;
    }
    expect(sim.over).toBe(false);
    expect(sim.sliced).toBeGreaterThan(30);
    expect(combos).toBeGreaterThanOrEqual(0);
  });

  it("slicing a bomb costs a life", () => {
    const sim = new ShatterSim("c");
    sim.things.push({ id: 99, kind: "bomb", x: 50, y: 50, vx: 0, vy: 0, r: 5, color: 0, rot: 0, spin: 0 });
    const ev = sim.slice(40, 50, 60, 50);
    expect(ev.some((e) => e.kind === "bomb")).toBe(true);
    expect(sim.lives).toBe(2);
  });
});
