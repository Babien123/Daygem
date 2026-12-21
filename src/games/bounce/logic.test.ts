import { describe, expect, it } from "vitest";
import { BounceSim, createBounce, DURATION, LIVES, MAX_LEN, MAX_PADS, pilot, TAP_LEN } from "./logic";

function play(seed: string) {
  const s = new BounceSim(seed);
  s.keyPad(0);
  let t = 0;
  while (!s.over && t < DURATION + 5) {
    const k = pilot(s);
    if (k !== null) s.keyPad(k);
    s.step(1 / 60);
    t += 1 / 60;
  }
  return s;
}

describe("bounce", { timeout: 60_000 }, () => {
  it("lays out the same gems and thorns for the same seed", () => {
    expect(createBounce("a")).toEqual(createBounce("a"));
    expect(createBounce("a")).not.toEqual(createBounce("b"));
  });

  it("keeps thorns out of the drop-in column", () => {
    for (const seed of ["a", "b", "c", "d", "e"]) for (const th of createBounce(seed).thorns) expect(Math.abs(th.x - 50) >= 12 || th.y >= 60).toBe(true);
  });

  it("waits for the first pad, then the ball falls", () => {
    const s = new BounceSim("x");
    s.step(1);
    expect(s.y).toBe(18);
    s.addPad(10, 130, 30, 130);
    s.step(0.3);
    expect(s.y).toBeGreaterThan(18);
  });

  it("a tap makes a flat pad, long strokes are cut, only two pads at once", () => {
    const s = new BounceSim("x");
    const tap = s.addPad(50, 100, 51, 100)!;
    expect(tap.y1).toBe(tap.y2);
    expect(Math.hypot(tap.x2 - tap.x1, 0)).toBeCloseTo(TAP_LEN);
    const long = s.addPad(0, 50, 90, 50)!;
    expect(Math.hypot(long.x2 - long.x1, long.y2 - long.y1)).toBeCloseTo(MAX_LEN);
    s.addPad(10, 10, 20, 20);
    expect(s.pads.length).toBe(MAX_PADS);
  });

  it("the ball bounces up off a pad, which shatters", () => {
    const s = new BounceSim("x");
    s.addPad(40, 60, 60, 60);
    let bounced = false;
    for (let i = 0; i < 120 && !bounced; i++) bounced = s.step(1 / 60).some((e) => e.kind === "bounce");
    expect(bounced).toBe(true);
    expect(s.vy).toBeLessThan(0);
    expect(s.pads.length).toBe(0);
  });

  it("a slanted key pad sends the ball that way", () => {
    for (const dir of [-1, 1] as const) {
      const s = new BounceSim("x");
      s.addPad(0, 139, 1, 139);
      s.step(0.4);
      s.keyPad(dir);
      let bounced = false;
      for (let i = 0; i < 60 && !bounced; i++) bounced = s.step(1 / 60).some((e) => e.kind === "bounce");
      expect(bounced).toBe(true);
      expect(Math.sign(s.vx)).toBe(dir);
      expect(s.vy).toBeLessThan(0);
    }
  });

  it("dropping the ball costs a life; three drops end the run", () => {
    const s = new BounceSim("x");
    s.addPad(0, 139, 1, 139);
    s.pads = [];
    let t = 0;
    while (!s.over && t < 30) {
      s.step(1 / 60);
      t += 1 / 60;
    }
    expect(s.over).toBe(true);
    expect(s.lives).toBe(0);
    expect(LIVES).toBe(3);
  });

  it("a simple pilot survives a good while and scores sensibly", () => {
    let total = 0;
    for (const seed of ["a", "b", "2026-12-20", "d"]) {
      const s = play(seed);
      expect(s.over).toBe(true);
      expect(s.t).toBeGreaterThan(25);
      expect(s.score).toBeGreaterThan(0);
      expect(s.score).toBeLessThan(2000);
      total += s.score;
    }
    expect(total / 4).toBeGreaterThan(150);
  });
});
