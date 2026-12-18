import { describe, expect, it } from "vitest";
import { createRounds, pick, ROUNDS, scoreAnswer, step } from "./logic";

describe("stray", () => {
  it("is deterministic and the stray is in the shoal", () => {
    const rs = createRounds("s");
    expect(createRounds("s")).toEqual(rs);
    expect(rs).toHaveLength(ROUNDS);
    for (const r of rs) expect(r.stray).toBeLessThan(r.agents.length);
  });
  it("the stray really moves differently", () => {
    for (const r of createRounds("m")) {
      const a = r.agents[0]!;
      const normal = step(r, a, false, 1, 0.1);
      const odd = step(r, a, true, 1, 0.1);
      const dn = Math.hypot(normal.x - a.x, normal.y - a.y);
      const ds = Math.hypot(odd.x - a.x, odd.y - a.y);
      const turn = Math.abs(Math.atan2(Math.sin(odd.dir - normal.dir), Math.cos(odd.dir - normal.dir)));
      if (r.kind === "fast") expect(ds / dn).toBeGreaterThan(1.8);
      else if (r.kind === "slow") expect(ds / dn).toBeLessThan(0.4);
      else expect(turn).toBeGreaterThan((38 * Math.PI) / 180);
    }
  });
  it("moves by time, not frames", () => {
    const r = createRounds("t")[0]!;
    const a = { ...r.agents[0]!, x: 50, y: 50 };
    const one = step(r, a, false, 0, 0.032);
    let b = { ...a };
    for (let k = 0; k < 4; k++) {
      const n = step(r, b, false, 0, 0.008);
      b = { ...b, x: n.x, y: n.y };
    }
    expect(b.x).toBeCloseTo(one.x, 4);
    expect(b.y).toBeCloseTo(one.y, 4);
  });
  it("taps favour the stray and score speed and combo", () => {
    const pts = [{ x: 10, y: 10 }, { x: 14, y: 10 }];
    expect(pick(pts, 1, 11, 10)).toBe(1);
    expect(pick(pts, 1, 4, 10)).toBe(0);
    expect(pick(pts, 1, 60, 60)).toBeNull();
    expect(scoreAnswer(true, 1000, 0).points).toBeGreaterThan(scoreAnswer(true, 6000, 0).points);
    expect(scoreAnswer(true, 1000, 5).points).toBeGreaterThan(scoreAnswer(true, 1000, 0).points);
  });
});
