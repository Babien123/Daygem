import { describe, expect, it } from "vitest";
import { createRng } from "@/platform/rng";
import { applyMove, canMove, cellXY, COLS, createMap, LIVES, type Map, type Move, roadReach, ROWS, scoreSiege, type Tower, TOWERS, WAVES, WaveSim } from "./logic";

function play(seed: string, choose: (map: Map, towers: Tower[], w: number) => Move) {
  const map = createMap(seed);
  let towers: Tower[] = [];
  let lives = LIVES;
  for (let w = 0; w < WAVES && lives > 0; w++) {
    const m = choose(map, towers, w);
    expect(canMove(map, towers, m)).toBe(true);
    towers = applyMove(towers, m);
    lives -= new WaveSim(map, towers, w).run().leaked;
  }
  return lives;
}
const bestCell = (map: Map, towers: Tower[], range: number) => {
  let b = -1;
  let bv = -1;
  for (let c = 0; c < COLS * ROWS; c++) {
    if (!canMove(map, towers, { type: "build", cell: c, kind: "arrow" })) continue;
    const v = roadReach(map, c, range);
    if (v > bv) [b, bv] = [c, v];
  }
  return b;
};

describe("siege", () => {
  it("lays a connected road from the left edge to the right edge", () => {
    for (let s = 0; s < 40; s++) {
      const { path, waves } = createMap(`d${s}`);
      expect(createMap(`d${s}`).path).toEqual(path);
      expect(cellXY(path[0]!)[0]).toBe(0);
      expect(cellXY(path[path.length - 1]!)[0]).toBe(COLS - 1);
      expect(new Set(path).size).toBe(path.length);
      for (let i = 1; i < path.length; i++) {
        const [ax, ay] = cellXY(path[i - 1]!);
        const [bx, by] = cellXY(path[i]!);
        expect(Math.abs(ax - bx) + Math.abs(ay - by)).toBe(1);
      }
      expect(waves).toHaveLength(WAVES);
      expect(waves[WAVES - 1]!.length).toBeGreaterThan(waves[0]!.length);
    }
  });
  it("won't build on the road or on a tower, and caps upgrades", () => {
    const map = createMap("x");
    expect(canMove(map, [], { type: "build", cell: map.path[3]!, kind: "arrow" })).toBe(false);
    const free = [...Array(COLS * ROWS).keys()].find((c) => !map.path.includes(c))!;
    let t = applyMove([], { type: "build", cell: free, kind: "cannon" });
    expect(canMove(map, t, { type: "build", cell: free, kind: "arrow" })).toBe(false);
    t = applyMove(applyMove(t, { type: "upgrade", cell: free }), { type: "upgrade", cell: free });
    expect(t[0]!.level).toBe(3);
    expect(canMove(map, t, { type: "upgrade", cell: free })).toBe(false);
  });
  it("an empty valley lets the whole first wave through", () => {
    const map = createMap("e");
    expect(new WaveSim(map, [], 0).run()).toEqual({ killed: 0, leaked: map.waves[0]!.length });
  });
  it("good placement holds; careless placement falls", () => {
    let good = 0;
    let bad = 0;
    for (let s = 0; s < 10; s++) {
      if (play(`m${s}`, (map, towers) => ({ type: "build", cell: bestCell(map, towers, TOWERS.arrow.range), kind: "arrow" })) >= LIVES - 2) good++;
      const rng = createRng(`r${s}`);
      const lives = play(`m${s}`, (map, towers) => {
        for (;;) {
          const m: Move = { type: "build", cell: rng.int(0, COLS * ROWS - 1), kind: rng.pick(["arrow", "cannon", "frost"] as const) };
          if (canMove(map, towers, m)) return m;
        }
      });
      if (lives <= 0) bad++;
    }
    expect(good).toBeGreaterThanOrEqual(8);
    expect(bad).toBeGreaterThanOrEqual(6);
  });
  it("scores stops, lives and a clean defence", () => {
    expect(scoreSiege(80, LIVES)).toEqual({ points: 800 + 600 + 300, clean: true });
    expect(scoreSiege(40, 3).points).toBe(580);
  });
});
