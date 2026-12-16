import { describe, expect, it } from "vitest";
import { check, finalScore, puzzleFor } from "./logic";
import { PUZZLES } from "./puzzles";

describe("quartets", () => {
  it("every puzzle has 16 distinct words in 4 groups of 4", () => {
    for (const p of PUZZLES) {
      expect(p).toHaveLength(4);
      const words = p.flatMap((g) => g.words);
      expect(new Set(words).size).toBe(16);
    }
  });
  it("checks guesses", () => {
    const { puzzle } = puzzleFor("x");
    const g = puzzle[0]!;
    expect(check(puzzle, g.words, []).kind).toBe("correct");
    expect(check(puzzle, [...g.words.slice(0, 3), puzzle[1]!.words[0]], []).kind).toBe("one-away");
    expect(check(puzzle, [puzzle[0]!.words[0], puzzle[1]!.words[0], puzzle[2]!.words[0], puzzle[3]!.words[0]], []).kind).toBe("wrong");
  });
  it("scores", () => {
    expect(finalScore(4, 0).bonus).toBe(200);
    expect(finalScore(4, 3).bonus).toBe(50);
    expect(finalScore(2, 4).groups.filter((g) => g.found)).toHaveLength(2);
  });
});
