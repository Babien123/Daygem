import { describe, expect, it } from "vitest";
import { createTargets, ROUNDS, scoreStop, verdict } from "./logic";

describe("tick", () => {
  it("picks six targets across short, medium and long", () => {
    const t = createTargets("x");
    expect(createTargets("x")).toEqual(t);
    expect(t).toHaveLength(ROUNDS);
    expect(t.filter((x) => x <= 4000)).toHaveLength(2);
    expect(t.filter((x) => x >= 7000)).toHaveLength(2);
    for (const x of t) expect(x % 10).toBe(0);
  });
  it("scores closeness", () => {
    expect(scoreStop(4000, 4010).points).toBe(250);
    expect(scoreStop(4000, 4200).points).toBeGreaterThan(scoreStop(4000, 3500).points);
    expect(scoreStop(4000, 5300).points).toBe(0);
    expect(verdict(-300)).toBe("A bit early");
  });
});
