import { describe, expect, it } from "vitest";
import { createMeadow, FEAR, HerdSim, pilot, ROUND_T, ROUNDS } from "./logic";

function play(seed: string, bot = true) {
  const s = new HerdSim(seed);
  s.point(50, 70);
  let t = 0;
  while (!s.over && t < ROUNDS * (ROUND_T + 3)) {
    if (bot) {
      const p = pilot(s);
      if (p) s.point(p.x, p.y);
    }
    s.step(1 / 60);
    t += 1 / 60;
  }
  return s;
}

describe("herd", { timeout: 60_000 }, () => {
  it("builds the same meadow for the same seed", () => {
    expect(createMeadow("a", 3)).toEqual(createMeadow("a", 3));
    expect(createMeadow("a", 3)).not.toEqual(createMeadow("b", 3));
  });

  it("keeps rocks and hollows clear of the ring, and wisps out of rocks", () => {
    for (const seed of ["a", "b", "c", "d", "e", "f"]) {
      for (let n = 1; n <= ROUNDS; n++) {
        const m = createMeadow(seed, n);
        expect(m.wisps.length).toBe(4 + n);
        for (const o of [...m.rocks, ...m.hollows]) expect(Math.hypot(o.x - m.pen.x, o.y - m.pen.y)).toBeGreaterThan(o.r + m.pen.r);
        for (const w of m.wisps) for (const rk of m.rocks) expect(Math.hypot(w.x - rk.x, w.y - rk.y)).toBeGreaterThan(rk.r);
        // The flock never starts inside the ring.
        for (const w of m.wisps) expect(Math.hypot(w.x - m.pen.x, w.y - m.pen.y)).toBeGreaterThan(m.pen.r + 20);
      }
    }
  });

  it("wisps flee from the lantern", () => {
    const s = new HerdSim("flee");
    const w = s.wisps[0]!;
    s.x = w.x - 6;
    s.y = w.y;
    s.target = { x: s.x, y: s.y };
    s.started = true;
    const x0 = w.x;
    for (let i = 0; i < 20; i++) s.step(1 / 60);
    expect(w.x).toBeGreaterThan(x0 + 1);
    expect(FEAR).toBeGreaterThan(10);
  });

  it("standing still pens nothing, and the four meadows run out of time", () => {
    const s = new HerdSim("idle");
    s.point(2, 2);
    let t = 0;
    while (!s.over && t < 200) {
      s.step(1 / 30);
      t += 1 / 30;
    }
    expect(s.over).toBe(true);
    expect(s.penned).toBe(0);
    expect(s.score).toBe(0);
    expect(t).toBeGreaterThan(ROUNDS * ROUND_T);
  });

  it("a shepherd bot pens most wisps and scores sensibly", () => {
    for (const seed of ["a", "b", "2026-12-20"]) {
      const s = play(seed);
      expect(s.over).toBe(true);
      expect(s.penned).toBeGreaterThan(14);
      expect(s.score).toBeGreaterThan(300);
      expect(s.score).toBeLessThan(1500);
    }
  });
});
