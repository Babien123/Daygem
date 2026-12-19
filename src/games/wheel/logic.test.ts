import { describe, expect, it } from "vitest";
import { compactRounds, createPuzzle, isPangram, judge, rankOf, scoreFind, streakAt, wordPoints } from "./logic";
import { WHEELS } from "./wheels";

describe("wheel", () => {
  it("every wheel is sound: words fit, use the centre, and a pangram exists", () => {
    expect(WHEELS.length).toBeGreaterThanOrEqual(100);
    for (const [letters, com, rest, bonus] of WHEELS) {
      expect(letters).toMatch(/^[A-Z]{8}$/);
      expect(new Set(letters).size).toBe(8);
      expect(letters).not.toContain("S");
      const words = [com, rest, bonus].flatMap((x) => (x ? x.split(" ") : []));
      expect(new Set(words).size).toBe(words.length);
      for (const w of words) {
        expect(w.length).toBeGreaterThanOrEqual(4);
        expect(w).toContain(letters[0]);
        for (const c of w) expect(letters).toContain(c);
      }
      expect(com.split(" ").some((w) => isPangram(w, letters)), letters).toBe(true);
      const n = [com, rest].flatMap((x) => (x ? x.split(" ") : [])).length;
      expect(n).toBeGreaterThanOrEqual(30);
      expect(n).toBeLessThanOrEqual(70);
    }
  });
  it("judges words", () => {
    const p = createPuzzle("t");
    const w = p.words[0]!;
    expect(judge(p, w, new Set())).toBe("ok");
    expect(judge(p, w, new Set([w]))).toBe("dupe");
    expect(judge(p, p.centre + p.centre, new Set())).toBe("short");
    expect(judge(p, p.outer.slice(0, 4).join(""), new Set())).toBe("centre");
    expect(judge(p, "QQQQ" + p.centre, new Set())).toBe(p.letters.includes("Q") ? "word" : "letters");
    expect(createPuzzle("t")).toEqual(p);
  });
  it("scores and ranks", () => {
    expect(wordPoints("TONE", "ABCDEFGH")).toBe(50);
    expect(wordPoints("CABBAGED", "ABCDEFGH")).toBe(230);
    expect(wordPoints("ABCDEFGH", "ABCDEFGH")).toBe(530);
    const p = createPuzzle("t");
    const a = scoreFind(p, p.words[0]!, 1000, 0);
    const b = scoreFind(p, p.words[1]!, 5000, streakAt([a], 5000, 0));
    expect(b.multiplier).toBe(1.1);
    expect(streakAt([a, b], 30_000, 0)).toBe(0);
    expect(streakAt([a, b], 9000, 4000)).toBe(1);
    expect(rankOf(0, 1000)).toBe(0);
    expect(rankOf(700, 1000)).toBe(5);
    expect(compactRounds(Array.from({ length: 90 }, () => ({ points: 10, quality: 1 }))).length).toBe(36);
  });
});
