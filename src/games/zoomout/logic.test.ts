import { describe, expect, it } from "vitest";
import { WORLD } from "@/games/kit/atlas";
import { BASE, cameraAt, createRounds, EARLY_MAX, niceKm, END_W, OPTIONS, patchOpacity, POOL, ROUND_MS, ROUNDS, scoreAnswer, ZOOM_MS } from "./logic";

const SEEDS = ["a", "b", "c", "2026-12-20", "2027-01-01", "zz", "q7", "seed-x"];

describe("zoomout data", () => {
  it("every pooled country is on the world map, with a starting spot or two on its own border", () => {
    const names = new Set(WORLD.countries.map((c) => c.name));
    expect(POOL.length).toBeGreaterThan(100);
    for (const c of POOL) {
      expect(names.has(c.name), c.name).toBe(true);
      expect(c.spots.length).toBeGreaterThanOrEqual(1);
      for (const s of c.spots) {
        // The starting spot is inside the country's bounding box (it sits on its border).
        const [x0, y0, x1, y1] = c.box;
        expect(s.x, c.name).toBeGreaterThanOrEqual(x0 - 2);
        expect(s.x, c.name).toBeLessThanOrEqual(x1 + 2);
        expect(s.y, c.name).toBeGreaterThanOrEqual(y0 - 2);
        expect(s.y, c.name).toBeLessThanOrEqual(y1 + 2);
        // The detailed patch always contains the country itself.
        expect(s.land.some((l) => l.n === c.name), c.name).toBe(true);
        for (const l of s.land) expect(names.has(l.n) || l.n.length > 0).toBe(true);
      }
    }
  });
});

describe("zoomout rounds", () => {
  it("eight different countries with six distinct options including the answer", () => {
    for (const seed of SEEDS) {
      const rs = createRounds(seed);
      expect(rs.length).toBe(ROUNDS);
      expect(new Set(rs.map((r) => r.country.name)).size).toBe(ROUNDS);
      for (const r of rs) {
        expect(r.options.length).toBe(OPTIONS);
        expect(new Set(r.options).size).toBe(OPTIONS);
        expect(r.options).toContain(r.country.name);
        expect(r.country.spots).toContain(r.spot);
      }
    }
  });
  it("starts with big countries and gets smaller", () => {
    for (const seed of SEEDS) {
      const rs = createRounds(seed);
      expect(rs[0]!.country.area).toBeGreaterThanOrEqual(700_000);
      expect(rs[ROUNDS - 1]!.country.area).toBeLessThan(200_000);
    }
  });
  it("is deterministic", () => {
    expect(createRounds("same").map((r) => r.country.name)).toEqual(createRounds("same").map((r) => r.country.name));
  });
});

describe("zoomout camera", () => {
  it("starts on the spot and pulls back steadily to the end width", () => {
    const r = createRounds("a")[3]!;
    const c0 = cameraAt(r, 0);
    expect(c0.w).toBeCloseTo(r.spot.w, 5);
    expect(c0.cx).toBeCloseTo(r.spot.x, 5);
    expect(c0.cy).toBeCloseTo(r.spot.y, 5);
    let last = 0;
    for (let ms = 0; ms <= ZOOM_MS; ms += 500) {
      const w = cameraAt(r, ms).w;
      expect(w).toBeGreaterThan(last);
      last = w;
    }
    expect(cameraAt(r, ZOOM_MS).w).toBeCloseTo(END_W, 5);
    expect(cameraAt(r, ROUND_MS).w).toBeCloseTo(END_W, 5);
  });
  it("the detailed patch is opaque at the start and gone before its edge shows", () => {
    for (const r of createRounds("b")) {
      expect(patchOpacity(r, r.spot.w)).toBe(1);
      expect(patchOpacity(r, r.spot.side * 0.9)).toBe(0);
    }
  });
});

describe("zoomout scoring", () => {
  const r = createRounds("a")[0]!;
  const wrong = r.options.find((o) => o !== r.country.name)!;
  it("pays for naming it early", () => {
    expect(scoreAnswer(r, r.country.name, 300, 0).points).toBe(BASE + EARLY_MAX);
    const mid = scoreAnswer(r, r.country.name, ZOOM_MS / 2, 0).points;
    expect(mid).toBeGreaterThan(BASE);
    expect(mid).toBeLessThan(BASE + EARLY_MAX);
    expect(scoreAnswer(r, r.country.name, ZOOM_MS + 1000, 0).points).toBe(BASE);
  });
  it("wrong or no answer scores nothing; streaks multiply", () => {
    expect(scoreAnswer(r, wrong, 300, 3).points).toBe(0);
    expect(scoreAnswer(r, null, ROUND_MS, 3).points).toBe(0);
    expect(scoreAnswer(r, r.country.name, 300, 4).points).toBeGreaterThan(BASE + EARLY_MAX);
  });
});

describe("zoomout scale bar", () => {
  it("rounds to 1, 2 or 5 x 10^n km", () => {
    expect(niceKm(12)).toBe(10);
    expect(niceKm(27)).toBe(20);
    expect(niceKm(40)).toBe(50);
    expect(niceKm(80)).toBe(100);
    expect(niceKm(430)).toBe(500);
    expect(niceKm(1300)).toBe(1000);
  });
});
