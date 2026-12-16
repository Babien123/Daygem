import { describe, expect, it } from "vitest";
import { createRounds, ROUNDS, scoreAnswer } from "./logic";

describe("odd tile", () => {
  it("grows the grid and shrinks the difference", () => {
    const r = createRounds("o");
    expect(createRounds("o")).toEqual(r);
    expect(r).toHaveLength(ROUNDS);
    for (const x of r) expect(x.odd).toBeLessThan(x.size * x.size);
    const turns = r.filter((x) => x.diff === "turn");
    for (let i = 1; i < turns.length; i++) expect(turns[i]!.amount).toBeLessThanOrEqual(turns[i - 1]!.amount);
    expect(r.map((x) => x.diff)).toContain("mirror");
  });
  it("scores bigger grids and faster finds higher", () => {
    expect(scoreAnswer(true, 400, 0, 7).points).toBeGreaterThan(scoreAnswer(true, 400, 0, 3).points);
    expect(scoreAnswer(true, 400, 0, 3).points).toBeGreaterThan(scoreAnswer(true, 4000, 0, 3).points);
    expect(scoreAnswer(false, 400, 3, 5).points).toBe(0);
  });
});
