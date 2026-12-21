import { describe, expect, it } from "vitest";
import { BUCKETS, createCourse, DART_MS, DURATION_MS, gain, MAX, MAX_MULT, MIN, multOf, orbAt, radiusAt, tellAt, TELL_MS, toRounds } from "./logic";

describe("tether", () => {
  it("is deterministic", () => {
    expect(createCourse("a")).toEqual(createCourse("a"));
    expect(createCourse("a")).not.toEqual(createCourse("b"));
  });

  it("stays inside the arena and moves smoothly between darts", () => {
    for (let s = 0; s < 30; s++) {
      const c = createCourse(`s${s}`);
      expect(c.points[c.points.length - 1]!.t).toBeGreaterThan(DURATION_MS);
      let prev = orbAt(c, 0);
      for (let t = 16; t <= DURATION_MS; t += 16) {
        const p = orbAt(c, t);
        expect(p.x).toBeGreaterThanOrEqual(MIN);
        expect(p.x).toBeLessThanOrEqual(MAX);
        expect(p.y).toBeGreaterThanOrEqual(MIN);
        expect(p.y).toBeLessThanOrEqual(MAX);
        const step = Math.hypot(p.x - prev.x, p.y - prev.y);
        // Darts are fast (a long way in DART_MS) but never teleport.
        expect(step).toBeLessThan(5);
        prev = p;
      }
    }
  });

  it("holds still during the tell, then dashes", () => {
    const c = Array.from({ length: 20 }, (_, i) => createCourse(`d${i}`)).find((x) => x.darts.length > 0)!;
    const d = c.darts[0]!;
    expect(tellAt(c, d - TELL_MS / 2)).toBe(true);
    expect(tellAt(c, d + 10)).toBe(false);
    const a = orbAt(c, d - TELL_MS + 5);
    const b = orbAt(c, d - 5);
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(0.01);
    const e = orbAt(c, d + DART_MS);
    expect(Math.hypot(e.x - b.x, e.y - b.y)).toBeGreaterThan(20);
  });

  it("every course has darts", () => {
    for (let s = 0; s < 30; s++) expect(createCourse(`k${s}`).darts.length).toBeGreaterThan(1);
  });

  it("starts at rest in the middle", () => {
    const c = createCourse("x");
    expect(orbAt(c, 0)).toEqual({ x: 50, y: 50 });
    expect(orbAt(c, 500)).toEqual({ x: 50, y: 50 });
  });

  it("scores time on target with a growing lock", () => {
    expect(radiusAt(0)).toBeGreaterThan(radiusAt(DURATION_MS));
    expect(multOf(0)).toBe(1);
    expect(multOf(1e9)).toBe(MAX_MULT);
    expect(gain(1000, 0)).toBeGreaterThan(20);
    expect(gain(1000, 1e6)).toBeCloseTo(60, 5);
    // Frame rate doesn't matter: a second in small or big steps scores about the same.
    let small = 0;
    let lock = 0;
    for (let i = 0; i < 125; i++) {
      small += gain(8, lock);
      lock += 8;
    }
    let big = 0;
    lock = 0;
    for (let i = 0; i < 30; i++) {
      big += gain(1000 / 30, lock);
      lock += 1000 / 30;
    }
    expect(Math.abs(small - big)).toBeLessThan(0.5);
    const r = toRounds([{ points: 10.4, onMs: 750 }]);
    expect(r.length).toBe(BUCKETS);
    expect(r[0]).toEqual({ points: 10, onMs: 750, quality: 0.5 });
    expect(r[1]!.points).toBe(0);
  });
});

describe("tether lock", () => {
  it("drains faster than it builds", async () => {
    const { drain, DRAIN } = await import("./logic");
    expect(drain(1000, 100)).toBe(1000 - 100 * DRAIN);
    expect(drain(100, 1000)).toBe(0);
  });
});
