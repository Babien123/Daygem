import { describe, expect, it } from "vitest";
import { COLS, createLayouts, ROWS, START_COUNT, levelPoints } from "./logic";

describe("trail", () => {
  it("places one more number each level, in distinct cells", () => {
    const l = createLayouts("x");
    expect(l).toEqual(createLayouts("x"));
    l.slice(0, 20).forEach((cells, i) => {
      expect(cells).toHaveLength(START_COUNT + i);
      expect(new Set(cells).size).toBe(cells.length);
      for (const c of cells) expect(c).toBeLessThan(COLS * ROWS);
    });
  });
  it("pays more for longer trails", () => {
    expect(levelPoints(10)).toBeGreaterThan(levelPoints(5) * 3);
  });
});
