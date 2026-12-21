import { describe, expect, it } from "vitest";
import { type Board, clear, COLS, createTumble, drop, dropInterval, dropTimes, filled, findWord, hasWord, isTumbleWord, rescue, positions, ROWS, scoreWord, START_ROWS, streakAt, surviveBonus, touching, TIME_MS } from "./logic";

describe("tumble", () => {
  it("starts with a playable well", () => {
    for (let s = 0; s < 200; s++) {
      const t = createTumble(`s${s}`);
      expect(t.initial.length).toBe(COLS);
      expect(filled(t.initial)).toBe(COLS * START_ROWS);
      expect(t.stream.length).toBeGreaterThanOrEqual(200);
      const path = findWord(t.initial);
      expect(path, `seed ${s}`).not.toBeNull();
    }
  });
  it("found paths are real, connected words", () => {
    const t = createTumble("x");
    const path = findWord(t.initial)!;
    const pos = positions(t.initial);
    const letters = new Map(t.initial.flat().map((x) => [x.id, x.ch]));
    expect(isTumbleWord(path.map((id) => letters.get(id)).join(""))).toBe(true);
    for (let i = 1; i < path.length; i++) expect(touching(pos.get(path[i - 1]!)!, pos.get(path[i]!)!)).toBe(true);
    expect(new Set(path).size).toBe(path.length);
  });
  it("a bot that keeps clearing survives, one that doesn't overflows", () => {
    for (const seed of ["a", "b", "c"]) {
      const t = createTumble(seed);
      const times = dropTimes(300).filter((x) => x < TIME_MS);
      let board: Board = t.initial;
      let id = 1000;
      let overflow = false;
      times.forEach((_, k) => {
        const r = drop(board, t.stream[k]!, ++id);
        if (!r) overflow = true;
        else board = r.board;
      });
      expect(overflow).toBe(true);
      // Clearing a word every three drops keeps it going.
      board = t.initial;
      overflow = false;
      let words = 0;
      times.forEach((_, k) => {
        if (k % 3 === 2) {
          const p = findWord(board);
          if (p) {
            board = clear(board, new Set(p));
            words++;
          }
        }
        const r = drop(board, t.stream[k]!, ++id);
        if (!r) overflow = true;
        else board = r.board;
      });
      expect(overflow, seed).toBe(false);
      expect(words).toBeGreaterThan(20);
      expect(Math.max(...board.map((c) => c.length))).toBeLessThanOrEqual(ROWS);
    }
  });
  it("gravity, pacing and scoring", () => {
    const b: Board = [[{ id: 1, ch: "C" }, { id: 2, ch: "A" }, { id: 3, ch: "T" }], [], [], [], [], []];
    expect(clear(b, new Set([2]))[0]!.map((t) => t.ch)).toEqual(["C", "T"]);
    expect(dropInterval(0)).toBe(1900);
    expect(dropInterval(TIME_MS)).toBe(800);
    expect(scoreWord("CAT", 0, 0).points).toBe(20);
    expect(scoreWord("CRANE", 0, 5).points).toBe(150);
    const f = [scoreWord("CAT", 1000, 0), scoreWord("DOG", 4000, 1)];
    expect(streakAt(f, 8000)).toBe(2);
    expect(streakAt(f, 11_000)).toBe(0);
    expect(surviveBonus(b)).toBe(150 + 10 * (COLS * ROWS - 3));
    expect(isTumbleWord("CUMS")).toBe(false);
  });
  it("rescue always leaves a word to find, even after big clears", () => {
    expect(rescue(createTumble("x").initial, 500)).toBeNull();
    for (let s = 0; s < 300; s++) {
      let board: Board = createTumble(`r${s}`).initial;
      let id = 1000;
      for (let k = 0; k < 8; k++) {
        const w = findWord(board)!;
        expect(w, `seed ${s} step ${k}`).not.toBeNull();
        board = clear(board, new Set(w));
        const r = rescue(board, id);
        if (r) {
          id += r.ids.length;
          expect(filled(r.board)).toBe(filled(board) + r.ids.length);
          board = r.board;
        }
        expect(hasWord(board), `seed ${s} step ${k}`).toBe(true);
      }
    }
    // An empty well gets a whole word.
    const empty: Board = Array.from({ length: COLS }, () => []);
    for (let n = 0; n < 10; n++) {
      const r = rescue(empty, n)!;
      expect(r.ids.length).toBe(3);
      expect(hasWord(r.board)).toBe(true);
    }
  });
});
