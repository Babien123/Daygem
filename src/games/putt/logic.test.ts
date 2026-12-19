import { describe, expect, it } from "vitest";
import { createCourse, HOLES, holePoints, MAX_PULL, MAX_STROKES, PuttSim, pullToward } from "./logic";

/** Plays a whole course: aims at the cup, or straight up when far below a wall. */
function play(seed: string, aim: (sim: PuttSim, shot: number) => { x: number; y: number }) {
  const sim = new PuttSim(seed);
  let shots = 0;
  while (!sim.over && shots < 200) {
    if (sim.sinking) {
      sim.nextHole();
      continue;
    }
    const pull = aim(sim, shots++);
    sim.shoot(pull.x, pull.y);
    for (let i = 0; i < 60 * 30 && sim.moving; i++) sim.step(1 / 60);
    if (!sim.moving && !sim.sinking) sim.step(1 / 60);
  }
  return sim;
}

describe("putt", () => {
  it("builds six different holes, the same for the same seed", () => {
    const a = createCourse("2026-12-19");
    expect(a).toHaveLength(HOLES);
    expect(new Set(a.map((h) => h.name)).size).toBe(HOLES);
    expect(createCourse("2026-12-19")).toEqual(a);
    expect(a[0]!.par).toBe(2);
  });

  it("scores fewer strokes higher", () => {
    expect(holePoints(1)).toBeGreaterThan(holePoints(2));
    expect(holePoints(2)).toBeGreaterThan(holePoints(3));
    expect(holePoints(9)).toBe(20);
  });

  it("a hole-in-one on an open line sinks and scores 300", () => {
    const sim = new PuttSim("ace");
    const h = sim.current;
    // Teleport onto an open line just below the cup.
    sim.ball = { x: h.cup.x, y: h.cup.y + 12 };
    sim.course[0] = { ...h, walls: [], bumpers: [], sand: [], water: [], spinner: null };
    sim.shoot(0, -MAX_PULL * 0.25);
    for (let i = 0; i < 600 && !sim.sinking; i++) sim.step(1 / 60);
    expect(sim.sinking).toBe(1);
    expect(sim.score).toBe(300);
  });

  it("always finishes: a dumb aim-at-the-cup bot completes the course", () => {
    for (const seed of ["a", "b", "c", "d"]) {
      const sim = play(seed, (s) => {
        const d = Math.hypot(s.current.cup.x - s.ball.x, s.current.cup.y - s.ball.y);
        return pullToward(s.ball, s.current.cup, Math.min(MAX_PULL, 6 + d * 0.3));
      });
      expect(sim.over).toBe(true);
      expect(sim.results).toHaveLength(HOLES);
      for (const r of sim.results) expect(r.strokes).toBeLessThanOrEqual(MAX_STROKES + 1);
      expect(sim.score).toBe(sim.results.reduce((t, r) => t + r.points, 0));
    }
  });

  it("water puts the ball back where the putt started", () => {
    const sim = new PuttSim("w");
    const h = sim.current;
    sim.course[0] = { ...h, walls: [], bumpers: [], sand: [], spinner: null, water: [{ x: 0, y: 0, w: 100, h: h.tee.y - 6 }] };
    const start = { ...sim.ball };
    sim.shoot(0, -MAX_PULL);
    let wet = false;
    for (let i = 0; i < 600 && sim.moving; i++) wet = sim.step(1 / 60).some((e) => e.kind === "water") || wet;
    expect(wet).toBe(true);
    expect(sim.ball).toEqual(start);
    expect(sim.strokes).toBe(1);
  });
});
