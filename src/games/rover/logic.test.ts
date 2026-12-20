import { describe, expect, it } from "vitest";
import { createRounds, PLANS, ROUNDS, run, scoreAnswer } from "./logic";

describe("rover", () => {
  it("follows relative orders", () => {
    // Facing east from (0,0): forward 2, turn right (now south), forward 1.
    const r = run(5, [0, 0], 1, [{ kind: "F", n: 2 }, { kind: "R" }, { kind: "F", n: 1 }])!;
    expect(r.end).toEqual([2, 1]);
    expect(r.dir).toBe(2);
    // Facing south, a left turn heads east.
    expect(run(5, [0, 0], 2, [{ kind: "L" }, { kind: "F", n: 1 }])!.end).toEqual([1, 0]);
    expect(run(5, [2, 2], 0, [{ kind: "U" }, { kind: "F", n: 2 }])!.end).toEqual([2, 4]);
    expect(run(5, [0, 0], 0, [{ kind: "F", n: 1 }])).toBeNull();
  });

  it("rounds stay on the board and left/right matters", () => {
    for (const d of ["easy", "normal", "hard"] as const)
      for (let k = 0; k < 40; k++) {
        const rs = createRounds(`s${k}`, d);
        expect(rs).toHaveLength(ROUNDS);
        rs.forEach((r, i) => {
          expect(r.kind).toBe(PLANS[d][i]!.kind);
          const res = run(r.size, r.start, r.startDir, r.moves)!;
          expect(res.end).toEqual(r.end);
          expect(r.answer).toEqual(r.kind === "end" ? r.end : r.start);
          expect(r.shown).toEqual(r.kind === "end" ? r.start : r.end);
          for (const [x, y] of r.path) expect(x >= 0 && y >= 0 && x < r.size && y < r.size).toBe(true);
          const sw = run(r.size + 20, [r.start[0] + 10, r.start[1] + 10], r.startDir, r.moves, true)!;
          expect([sw.end[0] - 10, sw.end[1] - 10]).not.toEqual(r.end);
          if (PLANS[d][i]!.uturn) expect(r.moves.some((m) => m.kind === "U")).toBe(true);
        });
      }
  });

  it("scores", () => {
    const r = createRounds("x")[0]!;
    expect(scoreAnswer(r, r.answer, 0, 0).points).toBe(220);
    expect(scoreAnswer(r, r.answer, r.ms, 0).points).toBe(100);
    expect(scoreAnswer(r, [r.answer[0] === 0 ? 1 : r.answer[0] - 1, r.answer[1]], 0, 0).points).toBe(30);
    expect(scoreAnswer(r, null, 0, 0).points).toBe(0);
  });
});
