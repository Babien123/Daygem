import { describe, expect, it } from "vitest";
import { createRun, HOPS, scoreHop, STOPS } from "./logic";

describe("capital run", () => {
  it("knows most capitals on the map", () => {
    expect(STOPS.size).toBeGreaterThan(90);
    expect(STOPS.get("Sweden")!.capital).toBe("Stockholm");
    expect(STOPS.get("Bosnia and Herz.")).toBeDefined();
  });
  it("each hop crosses one real border, decoys don't, no stop twice", () => {
    for (const seed of ["a", "b", "c", "2026-12-17", "2027-03-01", "x1", "x2"]) {
      const run = createRun(seed);
      expect(run).toHaveLength(HOPS);
      const seen = new Set<string>();
      run.forEach((h, i) => {
        expect(h.from.country.nb).toContain(h.to.country.name);
        if (i > 0) expect(h.from).toBe(run[i - 1]!.to);
        expect(h.options).toHaveLength(4);
        expect(new Set(h.options.map((o) => o.capital)).size).toBe(4);
        for (const o of h.options) if (o !== h.to) expect(h.from.country.nb).not.toContain(o.country.name);
        seen.add(h.from.country.name);
      });
      seen.add(run[HOPS - 1]!.to.country.name);
      expect(seen.size).toBe(HOPS + 1);
    }
  });
  it("scores", () => {
    const h = createRun("a")[0]!;
    expect(scoreHop(h, h.to.capital, 500, 0).points).toBe(250);
    expect(scoreHop(h, "Nowhere", 500, 3).points).toBe(0);
    expect(scoreHop(h, null, 500, 3).points).toBe(0);
  });
});
