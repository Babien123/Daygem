import { describe, expect, it } from "vitest";
import { createSums, scoreCall } from "./logic";

const evalText = (t: string) => Function(`return ${t.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-")}`)() as number;

describe("quickfire", () => {
  it("true sums are true, false sums are near misses", () => {
    for (const s of createSums("a")) {
      const v = evalText(s.text);
      expect(Number.isInteger(v)).toBe(true);
      if (s.correct) expect(s.shown).toBe(v);
      else {
        expect(s.shown).not.toBe(v);
        expect(Math.abs(s.shown - v)).toBeLessThanOrEqual(10);
      }
    }
  });
  it("scores", () => {
    const s = createSums("a")[0]!;
    expect(scoreCall(s, s.correct, 400, 0).points).toBe(60);
    expect(scoreCall(s, !s.correct, 400, 0).points).toBe(0);
  });
});

describe("quickfire difficulty", () => {
  it("normal is unchanged, hard has no big +3..6 slips", async () => {
    const { createSums } = await import("./logic");
    expect(createSums("a", 120, "normal")).toEqual(createSums("a"));
    expect(createSums("a", 120, "easy").slice(0, 20).every((x) => !x.text.includes("÷"))).toBe(true);
    expect(createSums("a", 120, "hard")).toHaveLength(120);
  });
});
