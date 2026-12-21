import { describe, expect, it } from "vitest";
import { ALL_DARTS, bestCheckout, CHECKOUTS, createCheckouts, dartValue, minDarts, scoreCheckout, throwDart } from "./logic";

describe("checkout", () => {
  it("knows the classic finishes", () => {
    expect(minDarts(40)).toBe(1);
    expect(minDarts(50)).toBe(1);
    expect(minDarts(41)).toBe(2);
    expect(minDarts(170)).toBe(3);
    for (const bogey of [159, 162, 163, 165, 166, 168, 169, 171, 1]) expect(minDarts(bogey)).toBe(0);
    expect(ALL_DARTS).toHaveLength(62);
  });

  it("bestCheckout really finishes in the fewest darts", () => {
    for (let r = 2; r <= 170; r++) {
      const c = bestCheckout(r);
      expect(c.length).toBe(minDarts(r));
      if (c.length) {
        expect(c.reduce((t, d) => t + dartValue(d), 0)).toBe(r);
        expect(c[c.length - 1]!.ring).toBe("D");
      }
    }
  });

  it("applies the bust rules", () => {
    expect(throwDart(40, { ring: "D", n: 20 }, 0).outcome).toBe("checkout");
    expect(throwDart(40, { ring: "T", n: 20 }, 0).outcome).toBe("bust");
    expect(throwDart(40, { ring: "S", n: 20 }, 0)).toEqual({ left: 20, outcome: "ok" });
    expect(throwDart(20, { ring: "S", n: 20 }, 0).outcome).toBe("bust"); // zero, but not a double
    expect(throwDart(21, { ring: "S", n: 20 }, 0).outcome).toBe("bust"); // left on 1
    expect(throwDart(30, { ring: "S", n: 5 }, 2).outcome).toBe("spent");
    expect(throwDart(50, { ring: "D", n: 25 }, 2).outcome).toBe("checkout");
  });

  it("generates finishable, rising, distinct targets", () => {
    for (const d of ["easy", "normal", "hard"] as const) {
      for (const seed of ["a", "b", "c", "daily:9"]) {
        const ts = createCheckouts(seed, d);
        expect(ts).toHaveLength(CHECKOUTS);
        expect(new Set(ts.map((t) => t.start)).size).toBe(CHECKOUTS);
        for (const t of ts) expect(t.min).toBe(minDarts(t.start)), expect(t.min).toBeGreaterThan(0);
      }
    }
    expect(createCheckouts("x")).toEqual(createCheckouts("x"));
  });

  it("scores", () => {
    const t = { start: 100, min: 2 };
    const fast = scoreCheckout(t, true, 1000, 2, 0, 0);
    expect(fast.points).toBe(250 + 100 + 150);
    expect(scoreCheckout(t, true, 1000, 3, 1, 0).points).toBe(250 + 150 - 40);
    expect(scoreCheckout(t, false, 1000, 3, 0, 0).points).toBe(0);
    expect(scoreCheckout(t, true, 1000, 2, 0, 5).points).toBe(Math.round(500 * 1.5));
  });
});
