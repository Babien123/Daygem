import { describe, expect, it } from "vitest";
import { allTopsVisible, createRounds, outline, PLANS, ROUNDS, scoreAnswer } from "./logic";

describe("viewpoint", () => {
  // y = 0 is the back row (north), x = 0 the west column.
  const h = [
    [3, 0, 1],
    [0, 2, 0],
    [1, 0, 0],
  ];
  it("computes the outline from each side, left to right as the viewer sees it", () => {
    expect(outline(h, "south")).toEqual([3, 2, 1]); // west to east
    expect(outline(h, "north")).toEqual([1, 2, 3]); // east to west
    expect(outline(h, "west")).toEqual([3, 2, 1]); // north to south
    expect(outline(h, "east")).toEqual([1, 2, 3]); // south to north
  });
  it("rounds have one right outline and three different wrong ones", () => {
    for (const d of ["easy", "normal", "hard"] as const)
      for (let s = 0; s < 30; s++) {
        const rs = createRounds(`s${s}`, d);
        expect(rs).toHaveLength(ROUNDS);
        rs.forEach((r, i) => {
          expect(r.heights).toHaveLength(PLANS[d][i]!.n);
          expect(PLANS[d][i]!.sides).toContain(r.side);
          expect(allTopsVisible(r.heights)).toBe(true);
          const keys = r.options.map((o) => o.join());
          expect(new Set(keys).size).toBe(4);
          expect(keys[r.correct]).toBe(outline(r.heights, r.side).join());
        });
      }
  });
  it("scores", () => {
    const r = createRounds("x")[0]!;
    expect(scoreAnswer(r, r.correct, 500, 0).points).toBe(250);
    expect(scoreAnswer(r, (r.correct + 1) % 4, 500, 0).points).toBe(0);
    expect(scoreAnswer(r, null, 500, 0).points).toBe(0);
  });
});
