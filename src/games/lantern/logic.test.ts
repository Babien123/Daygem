import { describe, expect, it } from "vitest";
import { COLS, createFloor, DIRS, distances, LanternSim, MAX_OIL, pilot, ROWS } from "./logic";

describe("lantern", { timeout: 60_000 }, () => {
  it("builds the same floor for the same seed", () => {
    expect(createFloor("a", 2)).toEqual(createFloor("a", 2));
    expect(createFloor("a", 1)).not.toEqual(createFloor("a", 2));
  });

  it("every floor is fully connected, with matching walls, stairs far away and flasks in dead ends", () => {
    for (const seed of ["a", "b", "c", "d"]) {
      for (let n = 1; n <= 8; n++) {
        const f = createFloor(seed, n);
        const d = distances(f.open, f.start);
        expect(d.every((x) => x >= 0)).toBe(true);
        expect(d[f.exit]).toBeGreaterThanOrEqual(Math.max(...d) * 0.7);
        for (let c = 0; c < COLS * ROWS; c++) {
          const x = c % COLS;
          const y = Math.floor(c / COLS);
          for (const dir of DIRS) {
            if (!(f.open[c]! & dir.bit)) continue;
            const nx = x + dir.dx;
            const ny = y + dir.dy;
            expect(nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS).toBe(true);
            expect(f.open[ny * COLS + nx]! & dir.back).toBeTruthy();
          }
        }
        expect(f.flasks.length).toBeGreaterThanOrEqual(2);
        for (const fl of f.flasks) expect([1, 2, 4, 8]).toContain(f.open[fl]);
        expect(new Set([f.start, f.exit, ...f.flasks, ...f.gems]).size).toBe(2 + f.flasks.length + f.gems.length);
      }
    }
  });

  it("walks along corridors and round bends, and stops at junctions", () => {
    const s = new LanternSim("walk");
    const open = s.floor.open[s.cell]!;
    const d = ([0, 1, 2, 3] as const).find((k) => open & DIRS[k].bit)!;
    s.queue(d);
    expect(s.dir).toBe(d);
    for (let i = 0; i < 600 && s.dir !== null; i++) s.step(1 / 60);
    expect(s.dir).toBeNull();
    const exits = ([0, 1, 2, 3] as const).filter((k) => s.floor.open[s.cell]! & DIRS[k].bit).length;
    expect(exits === 1 || exits >= 3 || s.cell === s.floor.exit || s.descend > 0).toBe(true);
  });

  it("oil burns down to nothing if you stand still, and the light shrinks", () => {
    const s = new LanternSim("idle");
    s.started = true;
    const r0 = s.radius;
    let ev: string[] = [];
    for (let i = 0; i < 60 * 40 && !s.over; i++) ev = ev.concat(s.step(1 / 60).map((e) => e.kind));
    expect(s.over).toBe(true);
    expect(ev).toContain("low");
    expect(ev).toContain("out");
    expect(s.radius).toBeLessThan(r0);
    expect(s.t).toBeGreaterThan(MAX_OIL - 1);
  });

  it("a pilot that knows the way goes several floors deep and the run ends", () => {
    for (const seed of ["a", "b", "2026-12-20"]) {
      const s = new LanternSim(seed);
      let t = 0;
      while (!s.over && t < 400) {
        const k = pilot(s);
        if (k !== null) s.queue(k);
        s.step(1 / 30);
        t += 1 / 30;
      }
      expect(s.over).toBe(true);
      expect(s.floorsDone).toBeGreaterThanOrEqual(3);
      expect(s.score).toBeGreaterThan(300);
      expect(s.score).toBeLessThan(5000);
    }
  });
});
