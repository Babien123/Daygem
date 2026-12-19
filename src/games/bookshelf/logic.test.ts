import { describe, expect, it } from "vitest";
import { CREATORS, PAIRS } from "./data";
import { createShelves, PER_SHELF, SHELVES, scoreWork, shelfBonus } from "./logic";

describe("bookshelf", () => {
  it("data is consistent", () => {
    const titles = CREATORS.flatMap((c) => c.works);
    expect(new Set(titles).size).toBe(titles.length);
    expect(new Set(CREATORS.map((c) => c.name)).size).toBe(CREATORS.length);
    for (const c of CREATORS) expect(c.works.length, c.name).toBeGreaterThanOrEqual(4);
    for (const [a, b] of PAIRS) {
      const ca = CREATORS.find((c) => c.name === a);
      const cb = CREATORS.find((c) => c.name === b);
      expect(ca, a).toBeDefined();
      expect(cb, b).toBeDefined();
      expect(ca!.field).toBe(cb!.field);
      expect(a).not.toBe(b);
    }
    expect(new Set(PAIRS.map(([a, b]) => [a, b].sort().join("|"))).size).toBe(PAIRS.length);
  });
  it("shelves are valid", () => {
    for (let s = 0; s < 300; s++) {
      const shelves = createShelves(`s${s}`);
      expect(shelves).toHaveLength(SHELVES);
      for (const sh of shelves) {
        expect(sh.works).toHaveLength(PER_SHELF);
        expect(new Set(sh.works.map((w) => w.title)).size).toBe(PER_SHELF);
        const l = CREATORS.find((c) => c.name === sh.left)!;
        const r = CREATORS.find((c) => c.name === sh.right)!;
        for (const w of sh.works) expect((w.side === "left" ? l : r).works).toContain(w.title);
        const nl = sh.works.filter((w) => w.side === "left").length;
        expect(nl === 2 || nl === 3).toBe(true);
      }
    }
  });
  it("scores", () => {
    const sh = createShelves("x")[0]!;
    const w = sh.works[0]!;
    expect(scoreWork(0, w, w.side, 300, 0).points).toBe(160);
    expect(scoreWork(0, w, w.side === "left" ? "right" : "left", 300, 0).points).toBe(0);
    expect(scoreWork(0, w, w.side, 300, 5).points).toBe(240);
    const all = sh.works.map((x) => scoreWork(0, x, x.side, 1000, 0));
    expect(shelfBonus(all, 0)).toBe(100);
    expect(shelfBonus(all.slice(0, 4), 0)).toBe(0);
  });
});
