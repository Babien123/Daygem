import { describe, expect, it } from "vitest";
import { asText, createEquations, scoreAnswer } from "./logic";

/** Evaluate one side of a check line like "3 × (5 − 2)". */
const calc = (side: string) => Function(`return (${side.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-")});`)() as number;

describe("solve", () => {
  it("every equation is true for its x, with whole answers", () => {
    for (const d of ["easy", "normal", "hard"] as const) {
      for (const seed of ["a", "b", "daily:1", "daily:2", "daily:3", "daily:4"]) {
        const es = createEquations(seed, d);
        expect(es).toHaveLength(50);
        for (const e of es) {
          expect(Number.isInteger(e.x)).toBe(true);
          if (d !== "hard") expect(e.x).toBeGreaterThan(0);
          const [l, r] = e.check.split(" = ");
          expect(calc(l!), `${asText(e)} / ${e.check}`).toBe(calc(r!));
          // The written equation is the check line with the value swapped for x.
          const lhs = asText(e).replace(/(\d)x/g, "$1 × x").replace(/(\d)\(/g, "$1 × (");
          const sides = lhs.split(" = ").map((s) => calc(s.replace(/x/g, `(${e.x})`)));
          expect(sides[0], asText(e)).toBe(sides[1]);
        }
      }
    }
  });
  it("climbs from one step to x on both sides", () => {
    const es = createEquations("ramp", "normal");
    expect(es[0]!.tier).toBe(0);
    expect(es[12]!.tier).toBe(3);
    expect(asText(es[0]!)).toMatch(/x/);
  });
  it("scores right answers with speed and combo", () => {
    const e = { parts: ["3", " + 4 = 19"], x: 5, tier: 1, check: "3 × 5 + 4 = 19" };
    expect(scoreAnswer(e, 5, 1000, 0).points).toBe(80 + 80);
    expect(scoreAnswer(e, 5, 1000, 5).points).toBe(240);
    expect(scoreAnswer(e, 4, 1000, 5).points).toBe(0);
    expect(scoreAnswer(e, null, 1000, 5).quality).toBe(0);
  });
});
