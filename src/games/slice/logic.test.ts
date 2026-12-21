import { describe, expect, it } from "vitest";
import { createRounds, dot, flatten, toCamera, hullOf, PLANS, ROUNDS, scoreAnswer, section, shapeDistance, SOLIDS, unit, type V2 } from "./logic";

const sq: V2[] = [[0, 0], [1, 0], [1, 1], [0, 1]];

describe("slice", () => {
  it("builds hulls", () => {
    expect(hullOf(SOLIDS.cube!.verts).faces).toHaveLength(6);
    expect(hullOf(SOLIDS.pyramid!.verts).faces).toHaveLength(5);
    expect(hullOf(SOLIDS.tetra!.verts).faces).toHaveLength(4);
    expect(hullOf(SOLIDS.hexprism!.verts).faces).toHaveLength(8);
    expect(hullOf(SOLIDS.octa!.verts).faces).toHaveLength(8);
  });

  it("cuts the classic sections of a cube", () => {
    const c = SOLIDS.cube!.verts;
    expect(section(c, [0, 0, 1], 0.3)).toHaveLength(4);
    const n = unit([1, 1, 1]);
    expect(section(c, n, 0)).toHaveLength(6); // regular hexagon through the middle
    const hex = flatten(section(c, n, 0), n);
    const regular = Array.from({ length: 6 }, (_, i) => [Math.cos(i * Math.PI / 3), Math.sin(i * Math.PI / 3)] as V2);
    expect(shapeDistance(hex, regular)).toBeLessThan(0.2);
    expect(section(c, n, 1.2)).toHaveLength(3); // corner off: a triangle
  });

  it("tells shapes apart up to turning, size and mirroring", () => {
    const big = sq.map(([x, y]) => [3 * y + 5, -3 * x] as V2);
    expect(shapeDistance(sq, big)).toBeLessThan(0.01);
    const rect: V2[] = [[0, 0], [2, 0], [2, 1], [0, 1]];
    expect(shapeDistance(sq, rect)).toBeGreaterThan(1.6);
    const tri: V2[] = [[0, 0], [4, 0], [1, 2]];
    const mirrored = tri.map(([x, y]) => [-x, y] as V2);
    expect(shapeDistance(tri, mirrored)).toBeLessThan(0.01);
    expect(shapeDistance(tri, sq)).toBe(99);
  });

  it("rounds have one clearly right answer", () => {
    for (const d of ["easy", "normal", "hard"] as const)
      for (let k = 0; k < 20; k++) {
        const rs = createRounds(`s${k}`, d);
        expect(rs).toHaveLength(ROUNDS);
        rs.forEach((r, i) => {
          expect(PLANS[d][i]!.solids.map((x) => SOLIDS[x]!.name)).toContain(r.solid);
          expect(r.options).toHaveLength(4);
          const truth = flatten(r.cut, r.n);
          expect(shapeDistance(r.options[r.correct]!, truth)).toBeLessThan(0.05);
          r.options.forEach((o, j) => {
            if (j !== r.correct) expect(shapeDistance(o, truth)).toBeGreaterThan(1.5);
          });
          const facing = Math.abs(dot(r.n, toCamera(r.view)));
          expect(facing).toBeGreaterThanOrEqual(0.4);
          expect(facing).toBeLessThanOrEqual(0.88);
          // At least one look-alike has the same number of corners.
          expect(r.options.filter((o, j) => j !== r.correct && o.length === truth.length).length).toBeGreaterThan(0);
        });
      }
  });

  it("answers land on every option", () => {
    const c = [0, 0, 0, 0];
    for (let k = 0; k < 30; k++) for (const r of createRounds(`m${k}`)) c[r.correct]!++;
    for (const v of c) expect(v).toBeGreaterThan(40);
  });

  it("scores", () => {
    const r = createRounds("x")[0]!;
    expect(scoreAnswer(r, r.correct, 0, 0).points).toBe(250);
    expect(scoreAnswer(r, r.correct, 20_000, 0).points).toBe(100);
    expect(scoreAnswer(r, null, 0, 0).points).toBe(0);
  });
});
