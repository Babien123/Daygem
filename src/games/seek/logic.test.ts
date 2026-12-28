import { describe, expect, it } from "vitest";
import { createPuzzle, lineCells, match, places, SIZE, WORDS } from "./logic";
import { THEMES } from "./themes";

describe("seek", () => {
  it("hides six theme words, readable along their cells", () => {
    for (let s = 0; s < 200; s++) {
      const p = createPuzzle(`s${s}`);
      expect(p).toEqual(createPuzzle(`s${s}`));
      expect(p.grid).toHaveLength(SIZE * SIZE);
      expect(p.placements).toHaveLength(WORDS);
      for (const pl of p.placements) {
        expect(p.theme.words).toContain(pl.word);
        expect(pl.cells.map((c) => p.grid[c]).join("")).toBe(pl.word);
        expect(lineCells(pl.cells[0]!, pl.cells[pl.cells.length - 1]!)).toEqual(pl.cells);
      }
    }
  });
  it("every word can be read in one place only, or the right word would count as a miss", () => {
    for (let s = 0; s < 1000; s++) {
      const p = createPuzzle(`one${s}`);
      for (const pl of p.placements) expect(places(p.grid, pl.word), `one${s}: ${pl.word}`).toBe(1);
    }
  });
  it("matches a selection either way round, once", () => {
    const p = createPuzzle("x");
    const pl = p.placements[0]!;
    expect(match(p, pl.cells, new Set())).toBe(pl);
    expect(match(p, [...pl.cells].reverse(), new Set())).toBe(pl);
    expect(match(p, pl.cells, new Set([pl.word]))).toBeNull();
    expect(lineCells(0, SIZE + 2)).toBeNull();
  });
  it("no theme word hides inside another (finding one would also show the other)", () => {
    for (const t of THEMES) for (const a of t.words) for (const b of t.words) if (a !== b) expect(b.includes(a) || [...b].reverse().join("").includes(a), `${t.name}: ${a} in ${b}`).toBe(false);
  });
  it("themes are unique", () => {
    expect(new Set(THEMES.map((t) => t.name)).size).toBe(THEMES.length);
    for (const t of THEMES) expect(new Set(t.words).size).toBe(t.words.length);
  });
  it("every puzzle places all six words", () => {
    for (let s = 0; s < 400; s++) expect(createPuzzle(`p${s}`).placements).toHaveLength(WORDS);
  });
  it("theme words are clean", () => {
    for (const t of THEMES) for (const w of t.words) expect(w).toMatch(/^[A-Z]{3,9}$/);
  });
});
