import { describe, expect, it } from "vitest";
import { createRounds, DIR_OPTIONS, type Gear, PLANS, radiusOf, ROUNDS, scoreAnswer, solve, TIP } from "./logic";

const g = (x: number, teeth: number): Gear => ({ x, y: 50, teeth, r: radiusOf(teeth), pulley: false });
const dist = (a: Gear, b: Gear) => Math.hypot(a.x - b.x, a.y - b.y);

describe("gears", () => {
  it("solves directions, speeds and jams", () => {
    const gears = [g(0, 10), g(20, 20), g(50, 10)];
    const mesh = [
      { a: 0, b: 1, kind: "mesh" as const },
      { a: 1, b: 2, kind: "mesh" as const },
    ];
    const s = solve(gears, mesh, 0, 1);
    expect(s.dirs).toEqual([1, -1, 1]);
    expect(s.speeds).toEqual([1, 0.5, 1]);
    expect(s.jammed).toBe(false);
    // A crossed belt flips, an open belt keeps.
    expect(solve(gears, [{ a: 0, b: 2, kind: "cross" }], 0, 1).dirs).toEqual([1, 0, -1]);
    expect(solve(gears, [{ a: 0, b: 2, kind: "belt" }], 0, -1).dirs).toEqual([-1, 0, -1]);
    // Triangle of meshes jams.
    expect(solve(gears, [...mesh, { a: 0, b: 2, kind: "mesh" }], 0, 1).jammed).toBe(true);
  });

  it("rounds are consistent with their answer", () => {
    for (const d of ["easy", "normal", "hard"] as const)
      for (let k = 0; k < 25; k++) {
        const rs = createRounds(`s${k}`, d);
        expect(rs).toHaveLength(ROUNDS);
        expect(rs[0]!.kind).toBe(PLANS[d].fixed[0]!.kind);
        for (const r of rs) {
          const opt = r.options[r.correct]!;
          const s = solve(r.gears, r.links, r.driver, r.driverDir);
          if (r.kind === "jam") expect(opt).toBe("jam");
          else if (r.kind === "still") {
            expect(opt).toBe("still");
            expect(s.dirs[r.target]).toBe(0);
            // The loose gear is clearly apart from every other gear.
            for (const [i, o] of r.gears.entries()) if (i !== r.target) expect(dist(o, r.gears[r.target]!)).toBeGreaterThan(o.r + r.gears[r.target]!.r + 2 * TIP + 4);
          } else {
            expect(s.jammed).toBe(false);
            expect(opt.startsWith(s.dirs[r.target]! > 0 ? "cw" : "ccw")).toBe(true);
            if (r.kind === "speed") expect(opt.endsWith(s.speeds[r.target]! > 1 ? "fast" : "slow")).toBe(true);
            else expect(r.options).toBe(DIR_OPTIONS);
          }
          expect(r.target).not.toBe(r.driver);
          // Meshing gears touch at their pitch circles.
          for (const l of r.links) if (l.kind === "mesh") expect(dist(r.gears[l.a]!, r.gears[l.b]!)).toBeCloseTo(r.gears[l.a]!.r + r.gears[l.b]!.r, 1);
        }
      }
  });

  it("answers are spread across the options", () => {
    const counts = new Map<string, number>();
    for (let k = 0; k < 40; k++) for (const r of createRounds(`m${k}`)) counts.set(r.options[r.correct]!, (counts.get(r.options[r.correct]!) ?? 0) + 1);
    expect(counts.get("cw")! / counts.get("ccw")!).toBeGreaterThan(0.6);
    expect(counts.get("cw")! / counts.get("ccw")!).toBeLessThan(1.6);
    expect(counts.get("jam")).toBeGreaterThan(20);
    expect(counts.get("still")).toBeGreaterThan(20);
  });

  it("scores", () => {
    const r = createRounds("x")[0]!;
    expect(scoreAnswer(r, r.correct, 0, 0).points).toBe(250);
    expect(scoreAnswer(r, r.correct, r.ms, 0).points).toBe(100);
    expect(scoreAnswer(r, (r.correct + 1) % 4, 0, 0).points).toBe(0);
    expect(scoreAnswer(r, null, r.ms, 3).correct).toBe(false);
  });
});
