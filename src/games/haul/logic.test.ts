import { describe, expect, it } from "vitest";
import { createLevels, efficiency, hintStep, isSolved, LEVELS_BY, type Position, scoreLevel, solvePath, solveSteps, step, stuckCrates, walkPath } from "./logic";

describe("haul", () => {
  it("solves a tiny level by search", () => {
    // 5×5 room, corridor row 2: player at col 1, crate at col 2, pad at col 3.
    const n = 5;
    const walls = Array.from({ length: n * n }, (_, i) => Math.floor(i / n) !== 2 || i % n === 0 || i % n === 4);
    expect(solveSteps(n, walls, [13], [12], 11)).toBe(1);
    // Player on the far side: the only push sends the crate into the dead end, away from the pad.
    expect(solveSteps(n, walls, [13], [12], 13)).toBe(-1);
  });
  it("makes solvable levels whose par is the true minimum", () => {
    for (const d of ["easy", "normal", "hard"] as const)
      for (const seed of ["a", "b", "daily:5"]) {
        const levels = createLevels(seed, d);
        levels.forEach((l, k) => {
          const [n, crates, minPush] = LEVELS_BY[d][k]!;
          expect(l.size).toBe(n);
          expect(l.crates).toHaveLength(crates);
          expect(l.goals).toHaveLength(crates);
          expect(l.pushes).toBeGreaterThanOrEqual(minPush);
          expect(l.crates.some((c) => l.goals.includes(c))).toBe(false);
          expect(l.walls[l.player]).toBe(false);
          expect(l.crates).not.toContain(l.player);
          expect(solveSteps(l.size, l.walls, l.goals, l.crates, l.player)).toBe(l.par);
          expect(l.par).toBeGreaterThanOrEqual(l.pushes);
        });
      }
  });
  it("steps, pushes and refuses double pushes", () => {
    const l = createLevels("a")[0]!;
    const pos: Position = { player: l.player, crates: l.crates };
    for (const dir of [0, 1, 2, 3] as const) {
      const r = step(l, pos, dir);
      if (!r) continue;
      expect(l.walls[r.player]).toBe(false);
      expect(r.crates).toHaveLength(l.crates.length);
    }
    const far = l.walls.findIndex((w, i) => !w && !l.crates.includes(i) && i !== l.player);
    const path = walkPath(l, pos, far);
    if (path) {
      let p: Position = pos;
      for (const d of path) p = step(l, p, d)!;
      expect(p.player).toBe(far);
      expect(p.crates).toEqual(l.crates);
    }
    expect(isSolved(l, l.goals)).toBe(true);
    expect(isSolved(l, l.crates)).toBe(false);
  });
  it("scores par and speed", () => {
    expect(efficiency(20, 20)).toBe(250);
    expect(efficiency(20, 24)).toBe(190);
    expect(efficiency(20, 40)).toBe(0);
    const l = createLevels("a")[1]!;
    const best = scoreLevel(l, true, 10_000, l.par);
    expect(best.points).toBeGreaterThan(scoreLevel(l, true, 10_000, l.par + 6).points);
    expect(scoreLevel(l, false, 10_000, 3).points).toBe(0);
  });
  it("returns a shortest solution path that really solves the level, and hints follow it", () => {
    for (const d of ["easy", "normal", "hard"] as const) {
      for (const l of createLevels("path", d)) {
        const path = solvePath(l.size, l.walls, l.goals, l.crates, l.player)!;
        expect(path).toHaveLength(l.par);
        let p: Position = { player: l.player, crates: l.crates };
        expect(hintStep(l, p)).toBe(path[0]);
        for (const dir of path) p = step(l, p, dir)!;
        expect(isSolved(l, p.crates)).toBe(true);
      }
    }
  });
  it("spots crates stuck in a corner, and gives no hint once stuck", () => {
    // 5×5 room with a 3×3 floor; pad in the middle, crate pushed into the top-left corner.
    const n = 5;
    const walls = Array.from({ length: n * n }, (_, i) => Math.floor(i / n) % 4 === 0 || i % n % 4 === 0);
    const l = { size: n, walls, goals: [12], crates: [7], player: 13, par: 0, pushes: 0 };
    expect(stuckCrates(l, [6])).toEqual([0]);
    expect(stuckCrates(l, [7])).toEqual([]);
    expect(hintStep(l, { player: 18, crates: [6] })).toBeNull();
  });
  it("charges for hints", () => {
    const l = createLevels("a")[0]!;
    expect(scoreLevel(l, true, 10_000, l.par, 1).points).toBe(scoreLevel(l, true, 10_000, l.par).points - 40);
  });
});
