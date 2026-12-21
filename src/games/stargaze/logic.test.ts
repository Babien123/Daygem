import { describe, expect, it } from "vitest";
import { createSkies, FIELD, isFind, ROUNDS } from "./logic";

const rel = (pts: { x: number; y: number }[]) => {
  const d: number[] = [];
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) d.push(Math.hypot(pts[i]!.x - pts[j]!.x, pts[i]!.y - pts[j]!.y));
  return d;
};

describe("stargaze", () => {
  it("is deterministic and seed dependent", () => {
    expect(createSkies("q")).toEqual(createSkies("q"));
    expect(createSkies("q")).not.toEqual(createSkies("r"));
  });

  it("hides the exact constellation (same distances and magnitudes) in the field", () => {
    for (let s = 0; s < 150; s++) {
      for (const sky of createSkies(`s${s}`)) {
        const real = sky.real.map((i) => sky.stars[i]!);
        expect(real).toHaveLength(sky.shape.length);
        const a = rel(sky.shape);
        const b = rel(real);
        a.forEach((d, i) => expect(Math.abs(d - b[i]!)).toBeLessThan(0.05));
        real.forEach((p, i) => expect(p.mag).toBe(sky.shape[i]!.mag));
        for (const p of sky.stars) {
          expect(p.x).toBeGreaterThanOrEqual(0);
          expect(p.x).toBeLessThanOrEqual(FIELD);
          expect(p.y).toBeGreaterThanOrEqual(0);
          expect(p.y).toBeLessThanOrEqual(FIELD);
        }
        // No other star crowds into the constellation's area.
        const others = sky.stars.filter((_, i) => !sky.real.includes(i));
        for (const p of others) expect(Math.hypot(p.x - sky.cx, p.y - sky.cy)).toBeGreaterThan(sky.reach - 4);
      }
    }
  }, 30_000);

  it("puts the decoy far from the real one, and a tap on it is not a find", () => {
    for (let s = 0; s < 150; s++) {
      for (const sky of createSkies(`d${s}`)) {
        if (sky.index >= 2) expect(sky.decoy.length).toBe(sky.shape.length);
        for (const i of sky.decoy) expect(isFind(sky, sky.stars[i]!.x, sky.stars[i]!.y)).toBe(false);
        for (const i of sky.real) expect(isFind(sky, sky.stars[i]!.x, sky.stars[i]!.y)).toBe(true);
      }
    }
  }, 30_000);

  it("ramps up: more stars and more rotation", () => {
    const skies = createSkies("ramp");
    expect(skies).toHaveLength(ROUNDS);
    expect(skies[0]!.rotation).toBe(0);
    expect(skies[6]!.stars.length).toBeGreaterThan(skies[0]!.stars.length + 30);
    expect(Math.abs(skies[6]!.rotation)).toBeGreaterThan(0);
  });
});
