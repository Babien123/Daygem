import { describe, expect, it } from "vitest";
import { averageMs, createTries, early, scoreTap, TRIES } from "./logic";

describe("flinch", () => {
  it("is deterministic, with waits you can't predict", () => {
    expect(createTries("x")).toEqual(createTries("x"));
    for (let s = 0; s < 300; s++) {
      const tries = createTries(`s${s}`);
      expect(tries).toHaveLength(TRIES);
      for (const t of tries) {
        expect(t.waitMs).toBeGreaterThanOrEqual(1500);
        expect(t.waitMs).toBeLessThanOrEqual(4200);
      }
    }
  });

  it("scores fast taps high and caps at the human floor", () => {
    expect(scoreTap(150).points).toBe(1000);
    expect(scoreTap(120).points).toBe(1000);
    expect(scoreTap(250).points).toBeGreaterThan(scoreTap(300).points);
    expect(scoreTap(700).points).toBe(100);
  });

  it("treats anticipation, early taps and misses as zero", () => {
    expect(scoreTap(60).kind).toBe("early");
    expect(scoreTap(60).points).toBe(0);
    expect(scoreTap(null).kind).toBe("miss");
    expect(early().points).toBe(0);
  });

  it("averages valid taps only", () => {
    expect(averageMs([scoreTap(200), scoreTap(300), early(), scoreTap(null)])).toBe(250);
    expect(averageMs([early()])).toBeNull();
  });
});
