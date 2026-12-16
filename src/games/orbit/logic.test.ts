import { describe, expect, it } from "vitest";
import { createObjects, OrbitSim, scoreOrbit, SLOT } from "./logic";

describe("orbit", () => {
  it("never blocks both lanes in one slot", () => {
    const objs = createObjects("x");
    expect(createObjects("x")).toEqual(objs);
    const blocks = objs.filter((o) => o.kind === "block");
    const slots = new Map<number, number>();
    for (const b of blocks) slots.set(b.slot, (slots.get(b.slot) ?? 0) + 1);
    expect([...slots.values()].every((n) => n === 1)).toBe(true);
    for (let i = 1; i < blocks.length; i++) if (blocks[i]!.slot - blocks[i - 1]!.slot === 1) expect(blocks[i]!.lane).toBe(blocks[i - 1]!.lane);
  });
  it("crashes if you never hop", () => {
    const sim = new OrbitSim(createObjects("idle"));
    for (let i = 0; i < 6000 && !sim.over; i++) sim.step(1 / 60);
    expect(sim.over).toBe(true);
  });
  it("an attentive player who hops in time survives a long while", () => {
    for (const seed of ["a", "b", "c"]) {
      const objs = createObjects(seed);
      const sim = new OrbitSim(objs);
      for (let i = 0; i < 60 * 60 && !sim.over; i++) {
        // Look one slot ahead (a human sees the whole lap) and hop if a block sits on our lane.
        const next = objs.find((o) => o.kind === "block" && o.slot * SLOT > sim.a + 0.12 && o.slot * SLOT < sim.a + 0.45);
        if (next && next.lane === sim.lane && sim.hop >= 1) sim.toggle();
        sim.step(1 / 60);
      }
      expect(sim.t).toBeGreaterThan(40);
      expect(sim.laps).toBeGreaterThan(10);
    }
  });
  it("scores sparks and laps", () => {
    expect(scoreOrbit(3, 2)).toBe(80);
  });
});
