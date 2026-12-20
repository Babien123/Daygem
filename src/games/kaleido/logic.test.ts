import { describe, expect, it } from "vitest";
import { brokenCells, buildSymmetric, createBoards, ROUNDS, sameTile, type Tile } from "./logic";

describe("kaleido", () => {
  it("is deterministic and seed dependent", () => {
    expect(createBoards("a")).toEqual(createBoards("a"));
    expect(createBoards("a")).not.toEqual(createBoards("b"));
  });

  it("builds perfectly symmetric boards", () => {
    const quad: Tile[] = [
      { shape: 1, corner: 0, color: 0 },
      { shape: 2, corner: 1, color: 1 },
      { shape: 3, corner: 2, color: 2 },
      { shape: 4, corner: 0, color: 0 },
    ];
    for (const sym of ["mirror", "turn"] as const) {
      const { tiles, orbit } = buildSymmetric(quad, 4, sym);
      expect(tiles.every(Boolean)).toBe(true);
      expect(brokenCells({ tiles, size: 4, symmetry: sym })).toEqual([]);
      for (const o of orbit) expect(new Set(o).size).toBe(4);
    }
    // Mirrored left-right, a top-left quarter disc becomes a top-right one.
    const m = buildSymmetric(quad, 4, "mirror").tiles;
    expect(m[3]).toEqual({ shape: 1, corner: 1, color: 0 });
    expect(m[15]).toEqual({ shape: 1, corner: 2, color: 0 });
    // Turned, the top-left corner tile turns into the top-right corner, pointing top-right.
    const t = buildSymmetric(quad, 4, "turn").tiles;
    expect(t[3]).toEqual({ shape: 1, corner: 1, color: 0 });
    expect(t[12]).toEqual({ shape: 1, corner: 3, color: 0 });
  });

  it("has exactly one tile that breaks the pattern, and it is the answer", () => {
    for (let s = 0; s < 200; s++) {
      for (const b of createBoards(`s${s}`)) {
        expect(b.tiles).toHaveLength(b.size * b.size);
        expect(brokenCells(b)).toEqual([b.answer]);
        expect(b.partners).toHaveLength(3);
        // The three partners agree with each other once mapped back, the answer doesn't: covered above.
        expect(b.partners).not.toContain(b.answer);
      }
    }
  }, 30_000);

  it("ramps: bigger boards, turned symmetry and orientation breaks later", () => {
    const bs = createBoards("ramp");
    expect(bs).toHaveLength(ROUNDS);
    expect(bs[0]!.size).toBeLessThan(bs[7]!.size);
    expect(bs[0]!.symmetry).toBe("mirror");
    expect(bs[7]!.symmetry).toBe("turn");
    for (let s = 0; s < 50; s++) {
      const b = createBoards(`r${s}`);
      expect(b[0]!.broke).toBe("color");
      expect(b[4]!.broke).toBe("orient");
      expect(b[7]!.broke).toBe("orient");
    }
  });

  it("treats empty and centred tiles as having no direction", () => {
    expect(sameTile({ shape: 4, corner: 1, color: 2 }, { shape: 4, corner: 3, color: 2 })).toBe(true);
    expect(sameTile({ shape: 0, corner: 1, color: 2 }, { shape: 0, corner: 0, color: 0 })).toBe(true);
    expect(sameTile({ shape: 1, corner: 1, color: 2 }, { shape: 1, corner: 3, color: 2 })).toBe(false);
  });
});
