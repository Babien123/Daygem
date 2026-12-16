import { describe, expect, it } from "vitest";
import { accuracyAt, CITIES, createRounds, distanceKm, mapProjection, onTargetStreak, ROUNDS, scoreAnswer } from "./logic";

describe("pinpoint content", () => {
  it("has enough cities in every tier", () => {
    for (const tier of [1, 2, 3]) expect(CITIES.filter((c) => c.tier === tier).length).toBeGreaterThanOrEqual(30);
  });

  it("is deterministic, gets harder, and never repeats a city or country", () => {
    expect(createRounds("a")).toEqual(createRounds("a"));
    for (let s = 0; s < 300; s++) {
      const r = createRounds(`s${s}`);
      expect(r).toHaveLength(ROUNDS);
      expect(r.map((x) => x.city.tier)).toEqual([1, 1, 2, 2, 3, 3]);
      expect(new Set(r.map((x) => x.city.country)).size).toBe(ROUNDS);
    }
  });

  it("projects and inverts map coordinates consistently", () => {
    const p = mapProjection();
    for (const c of CITIES.slice(0, 20)) {
      const xy = p([c.lon, c.lat])!;
      const back = p.invert!(xy)!;
      expect(distanceKm(back, [c.lon, c.lat])).toBeLessThan(1);
    }
  });

  it("measures real distances", () => {
    // Stockholm to Paris is about 1,545 km
    const sto = CITIES.find((c) => c.name === "Stockholm")!;
    const par = CITIES.find((c) => c.name === "Paris")!;
    expect(distanceKm([sto.lon, sto.lat], [par.lon, par.lat])).toBeGreaterThan(1500);
    expect(distanceKm([sto.lon, sto.lat], [par.lon, par.lat])).toBeLessThan(1600);
  });
});

describe("pinpoint scoring", () => {
  const round = createRounds("score")[0]!;
  const at = (dLon: number): [number, number] => [round.city.lon + dLon, round.city.lat];

  it("falls off with distance", () => {
    expect(accuracyAt(0)).toBe(1);
    expect(accuracyAt(100)).toBeGreaterThan(accuracyAt(300));
    expect(accuracyAt(300)).toBeGreaterThan(accuracyAt(1000));
    expect(accuracyAt(3000)).toBe(0);
  });

  it("pays speed only when close, and combos on-target answers", () => {
    const close = scoreAnswer(round, at(0.2), 2500, 2);
    const far = scoreAnswer(round, at(40), 2500, 2);
    expect(close.onTarget).toBe(true);
    expect(close.multiplier).toBeCloseTo(1.2);
    expect(close.speedPoints).toBeGreaterThan(250);
    expect(far.speedPoints).toBeLessThan(close.speedPoints / 3);
    expect(far.multiplier).toBe(1);
    expect(onTargetStreak([close, close, far])).toBe(0);
    expect(scoreAnswer(round, null, 15000).points).toBe(0);
  });
});
