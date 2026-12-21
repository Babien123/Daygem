import { describe, expect, it } from "vitest";
import { createMoments, formatUtc, isDay, MARGIN_DEG, marginOver, MOMENT_MS, scoreCall, SIM_RATE, simUtc, subsolarPoint, sunAngle } from "./logic";

const utc = (s: string) => Date.parse(`${s}Z`);

describe("daylight sun position", () => {
  it("matches known subsolar points", () => {
    // June solstice: sun over the Tropic of Cancer; equation of time about -1.7 min, so 0.4° east of Greenwich at 12:00 UTC.
    const [lon1, lat1] = subsolarPoint(utc("2026-06-21T12:00:00"));
    expect(lat1).toBeCloseTo(23.44, 1);
    expect(lon1).toBeGreaterThan(0.1);
    expect(lon1).toBeLessThan(0.8);
    // Early November: equation of time about +16.4 min, so solar noon at Greenwich is 11:43.6 UTC.
    const [lon2, lat2] = subsolarPoint(utc("2026-11-03T11:43:36"));
    expect(Math.abs(lon2)).toBeLessThan(0.15);
    expect(lat2).toBeCloseTo(-15.2, 0);
    // March equinox: declination near 0.
    expect(Math.abs(subsolarPoint(utc("2026-03-20T14:46:00"))[1])).toBeLessThan(0.05);
  });
  it("knows sunrise and the midnight sun", () => {
    // Stockholm, 21 June: sunrise about 01:31 UTC, sunset about 20:08 UTC.
    const sthlm: [number, number] = [18.07, 59.33];
    expect(isDay(sthlm, utc("2026-06-21T01:10:00"))).toBe(false);
    expect(isDay(sthlm, utc("2026-06-21T01:50:00"))).toBe(true);
    expect(isDay(sthlm, utc("2026-06-21T19:50:00"))).toBe(true);
    expect(isDay(sthlm, utc("2026-06-21T20:30:00"))).toBe(false);
    // Tromsø has the midnight sun in June and polar night in December.
    const tromso: [number, number] = [18.96, 69.65];
    expect(isDay(tromso, utc("2026-06-21T23:00:00"))).toBe(true);
    expect(isDay(tromso, utc("2026-12-21T11:00:00"))).toBe(false);
    // Sydney at noon local in January (01:00 UTC) is day; at 15:00 UTC (2 am local) night.
    expect(isDay([151.21, -33.87], utc("2026-01-10T01:00:00"))).toBe(true);
    expect(isDay([151.21, -33.87], utc("2026-01-10T15:00:00"))).toBe(false);
  });
  it("sun angle is 0 under the sun and 180 opposite", () => {
    const t = utc("2026-05-01T08:00:00");
    const [lon, lat] = subsolarPoint(t);
    expect(sunAngle([lon, lat], t)).toBeCloseTo(0, 5);
    expect(sunAngle([lon + 180, -lat], t)).toBeCloseTo(180, 4);
  });
});

describe("daylight moments", () => {
  it("every card is right for the whole moment and well clear of the line", () => {
    for (const seed of ["a", "b", "c", "2026-12-20", "x9"]) {
      const ms = createMoments(seed);
      expect(ms.length).toBeGreaterThanOrEqual(8);
      for (const m of ms) {
        expect(m.cards.length).toBeGreaterThanOrEqual(8);
        expect(new Set(m.cards.map((c) => c.city.name)).size).toBe(m.cards.length);
        for (const c of m.cards) {
          expect(marginOver(c.city, m.startUtc)).toBeGreaterThanOrEqual(MARGIN_DEG);
          for (const t of [0, MOMENT_MS / 3, MOMENT_MS, MOMENT_MS * 3]) expect(isDay([c.city.lon, c.city.lat], simUtc(m, t))).toBe(c.day);
        }
      }
    }
  });
  it("mixes day and night, and starts with famous cities", () => {
    let day = 0;
    let all = 0;
    for (const seed of ["a", "b", "c", "d", "e", "f"]) {
      const ms = createMoments(seed);
      expect(ms[0]!.cards.every((c) => c.city.tier === 1)).toBe(true);
      for (const m of ms) for (const c of m.cards) (all++, c.day && day++);
    }
    expect(day / all).toBeGreaterThan(0.35);
    expect(day / all).toBeLessThan(0.65);
  });
  it("the clock runs one hour per 12 s and stops at the end of the moment", () => {
    const m = createMoments("a")[0]!;
    expect(simUtc(m, 12_000 / 2) - m.startUtc).toBe(6_000 * SIM_RATE);
    expect(simUtc(m, 99_000)).toBe(simUtc(m, MOMENT_MS));
    expect(SIM_RATE * 12_000).toBe(3_600_000);
  });
  it("scores and formats", () => {
    const card = createMoments("a")[0]!.cards[0]!;
    expect(scoreCall(card, card.day, 300, 0).points).toBe(160);
    expect(scoreCall(card, !card.day, 300, 0).points).toBe(0);
    expect(scoreCall(card, card.day, 10_000, 5).points).toBe(150);
    expect(formatUtc(utc("2026-06-21T05:07:00"))).toEqual({ date: "21 Jun", time: "05:07" });
  });
});
