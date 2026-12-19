import { describe, expect, it } from "vitest";
import { BALL_R, ballX, createRounds, ROUNDS, scoreTap } from "./logic";

describe("eclipse", () => {
  it("deals ten rolls whose target is behind the wall", () => {
    for (let s = 0; s < 40; s++) {
      const r = createRounds(`e${s}`);
      expect(createRounds(`e${s}`)).toEqual(r);
      expect(r).toHaveLength(ROUNDS);
      for (const x of r) {
        expect(x.targetMs).toBeGreaterThan(900);
        expect(x.targetMs).toBeLessThan(6000);
        // At the target time the ball is on the line.
        expect(ballX(x, x.targetMs)).toBeCloseTo(x.lineX, 0);
        if (x.kind !== "bounce") expect(x.lineX).toBeGreaterThan(x.wallFrom + BALL_R);
        else expect(ballX(x, x.targetMs * 0.9)).toBeGreaterThan(x.wallFrom + BALL_R);
      }
    }
  });
  it("slows and speeds as it says", () => {
    const r = createRounds("k");
    const slow = r.find((x) => x.kind === "slowing")!;
    expect(slow.acc).toBeLessThan(0);
    expect(ballX(slow, 200) - ballX(slow, 0)).toBeGreaterThan(ballX(slow, slow.targetMs) - ballX(slow, slow.targetMs - 200));
    expect(r.find((x) => x.kind === "speeding")!.acc).toBeGreaterThan(0);
  });
  it("scores by ms off", () => {
    const r = createRounds("t")[0]!;
    expect(scoreTap(r, r.targetMs + 10, 0).points).toBe(200);
    expect(scoreTap(r, r.targetMs - 100, 0).offMs).toBe(-100);
    expect(scoreTap(r, r.targetMs + 500, 0).points).toBe(0);
    expect(scoreTap(r, null, 0).points).toBe(0);
  });
});
