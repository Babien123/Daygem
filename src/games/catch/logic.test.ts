import { describe, expect, it } from "vitest";
import { createDrops, DURATION_MS, scoreDrop } from "./logic";

describe("catch", () => {
  it("is deterministic and always leaves a lane to stand in", () => {
    expect(createDrops("a")).toEqual(createDrops("a"));
    for (let s = 0; s < 200; s++) {
      const drops = createDrops(`s${s}`);
      expect(drops.length).toBeGreaterThan(50);
      const byArrive = new Map<number, typeof drops>();
      for (const d of drops) {
        expect(d.atMs).toBeGreaterThanOrEqual(0);
        expect(d.arriveMs).toBeLessThanOrEqual(DURATION_MS);
        expect(d.arriveMs - d.atMs).toBeGreaterThan(900);
        byArrive.set(d.arriveMs, [...(byArrive.get(d.arriveMs) ?? []), d]);
      }
      for (const group of byArrive.values()) {
        expect(group.length).toBeLessThanOrEqual(2);
        expect(new Set(group.map((d) => d.lane)).size).toBe(group.length);
        expect(group.filter((d) => d.kind === "rock").length).toBeLessThanOrEqual(1);
      }
      // Arrivals never pile up faster than a person can move.
      const times = [...byArrive.keys()].sort((a, b) => a - b);
      for (let i = 1; i < times.length; i++) expect(times[i]! - times[i - 1]!).toBeGreaterThan(300);
      expect(drops.slice(0, 3).every((d) => d.kind === "gem")).toBe(true);
    }
  });

  it("scores catches with combo, nothing for rocks", () => {
    expect(scoreDrop("gem", true, 0).points).toBe(60);
    expect(scoreDrop("gem", true, 5).points).toBe(90);
    expect(scoreDrop("gold", true, 0).points).toBe(200);
    expect(scoreDrop("gem", false, 3).points).toBe(0);
    expect(scoreDrop("rock", true, 3)).toMatchObject({ outcome: "crash", points: 0 });
    expect(scoreDrop("rock", false, 3)).toMatchObject({ outcome: "missed", points: 0 });
  });
});
