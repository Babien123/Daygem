import { describe, expect, it } from "vitest";
import { CITIES } from "@/games/pinpoint/logic";
import { angleGap, createRounds, rhumbBearing, ROUNDS, scoreAim } from "./logic";

const city = (name: string) => CITIES.find((c) => c.name === name)!;

describe("heading", () => {
  it("rhumb bearings match known headings", () => {
    const at = (lat: number, lon: number) => ({ name: "", country: "", tier: 1 as const, lat, lon });
    expect(rhumbBearing(at(0, 0), at(10, 0))).toBeCloseTo(0, 5);
    expect(rhumbBearing(at(0, 0), at(0, 10))).toBeCloseTo(90, 5);
    expect(rhumbBearing(at(0, 0), at(-10, 0))).toBeCloseTo(180, 5);
    expect(rhumbBearing(at(0, 170), at(0, -170))).toBeCloseTo(90, 5); // short way across the date line
    // London to New York: a little south of west on a Mercator map.
    const b = rhumbBearing(city("London"), city("New York"));
    expect(b).toBeGreaterThan(255);
    expect(b).toBeLessThan(265);
  });
  it("angle gaps wrap around north", () => {
    expect(angleGap(350, 10)).toBe(20);
    expect(angleGap(10, 350)).toBe(20);
    expect(angleGap(90, 270)).toBe(180);
  });
  it("six spread-out rounds per day", () => {
    for (const seed of ["a", "b", "2026-12-17"]) {
      const rs = createRounds(seed);
      expect(rs).toHaveLength(ROUNDS);
      for (const r of rs) {
        expect(r.from.country).not.toBe(r.to.country);
        expect(r.km).toBeGreaterThanOrEqual(1200);
      }
    }
  });
  it("scores by how close the aim is", () => {
    const r = createRounds("a")[0]!;
    expect(scoreAim(r, r.bearing, 1000, 0).points).toBe(750);
    expect(scoreAim(r, r.bearing + 60, 1000, 0).points).toBe(0);
    expect(scoreAim(r, null, 1000, 0).points).toBe(0);
    const mid = scoreAim(r, (r.bearing + 20) % 360, 20_000, 0);
    expect(mid.points).toBeGreaterThan(150);
    expect(mid.points).toBeLessThan(260);
    expect(mid.onTarget).toBe(false);
  });
});
