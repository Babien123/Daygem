import { describe, expect, it } from "vitest";
import { createGrids, GRIDS, links, reachable, scoreGrid, shortestRoute } from "./logic";

describe("stepping", () => {
  it("links", () => {
    expect(links(6, 18)).toBe(true);
    expect(links(18, 6)).toBe(true);
    expect(links(6, 9)).toBe(false);
    expect(links(6, 6)).toBe(false);
  });

  it("every grid has a real route; the stored one is shortest and valid", () => {
    let fallbacks = 0;
    for (const d of ["easy", "normal", "hard"] as const) {
      for (let s = 0; s < 20; s++) {
        const gs = createGrids(`g${s}`, d);
        expect(gs).toHaveLength(GRIDS);
        for (const g of gs) {
          expect(g.cells).toHaveLength(g.rows * g.cols);
          expect(Math.min(...g.cells)).toBeGreaterThanOrEqual(2);
          const r = shortestRoute(g)!;
          expect(r.length - 1).toBe(g.shortest);
          expect(g.route[0]).toBe(0);
          expect(g.route[g.route.length - 1]).toBe(g.rows * g.cols - 1);
          for (let k = 1; k < g.route.length; k++) expect(links(g.cells[g.route[k - 1]!]!, g.cells[g.route[k]!]!)).toBe(true);
          if (new Set(g.cells).size <= 2) fallbacks++;
          expect(g.shortest).toBeGreaterThanOrEqual(g.rows + g.cols - 2);
          expect(reachable(g)).toBeGreaterThan(g.shortest);
        }
      }
    }
    expect(fallbacks).toBe(0);
  }, 30_000);

  it("scores", () => {
    const g = createGrids("a")[0]!;
    expect(scoreGrid(g, true, 100, g.shortest, 0, 0).points).toBe(200 + 15 * g.shortest + 100 + 200);
    expect(scoreGrid(g, true, 100, g.shortest + 2, 1, 0).points).toBe(200 + 15 * g.shortest + 200 - 15);
    expect(scoreGrid(g, false, 100, 3, 0, 0).points).toBe(0);
  });
});
