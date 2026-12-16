import { describe, expect, it } from "vitest";
import { createRounds, scoreStop } from "./logic";

describe("dead on", () => {
  it("rounds get longer", () => {
    const r = createRounds("x");
    expect(r).toHaveLength(5);
    expect(r[4]!.targetMs).toBeGreaterThan(r[0]!.targetMs);
  });
  it("scores error", () => {
    expect(scoreStop(5000, 5010).points).toBe(1000);
    expect(scoreStop(5000, 6300).points).toBe(0);
    expect(scoreStop(5000, 5100).points).toBeGreaterThan(scoreStop(5000, 5400).points);
    expect(scoreStop(5000, 4900).errorMs).toBe(-100);
  });
});
