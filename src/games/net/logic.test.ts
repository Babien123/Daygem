import { describe, expect, it } from "vitest";
import { ROTATIONS, vkey } from "@/games/kit/spatial-cube";
import { allNets, type Cell, canShow, createRounds, fold, foldFaces, isNet, type Net, paint, ROUNDS, view } from "./logic";

const canon = (cells: Cell[]) => {
  const forms: string[] = [];
  let cur = cells;
  for (let f = 0; f < 2; f++) {
    for (let r = 0; r < 4; r++) {
      cur = cur.map(([x, y]) => [-y, x] as Cell);
      const mx = Math.min(...cur.map((c) => c[0]));
      const my = Math.min(...cur.map((c) => c[1]));
      forms.push(cur.map(([x, y]) => `${x - mx},${y - my}`).sort().join(" "));
    }
    cur = cur.map(([x, y]) => [-x, y] as Cell);
  }
  return forms.sort()[0]!;
};

describe("net", () => {
  it("finds exactly the 11 cube nets", () => {
    const free = new Set(allNets().map(canon));
    expect(free.size).toBe(11);
    // A straight row of six, and a 2x3 block, are not nets.
    expect(isNet([[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0]])).toBe(false);
    expect(isNet([[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]])).toBe(false);
  });
  it("folds a cross with the right opposite faces", () => {
    //   .A..
    //   BCDE
    //   .F..
    const cross: Cell[] = [[1, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2]];
    const f = foldFaces(cross);
    const opp = (a: string, b: string) => a.split(",").map(Number).every((v, i) => v === -Number(b.split(",")[i]));
    expect(opp(f[0]!, f[5]!)).toBe(true); // A, F
    expect(opp(f[1]!, f[3]!)).toBe(true); // B, D
    expect(opp(f[2]!, f[4]!)).toBe(true); // C, E
  });
  it("a glyph's right and down point at the faces of the squares to its right and below", () => {
    for (const shape of allNets()) {
      const net: Net = shape.map(([x, y], i) => ({ x, y, sym: 6 + i, turn: 0 }));
      const cube = fold(net);
      const where = new Map(foldFaces(shape).map((k, i) => [`${shape[i]![0]},${shape[i]![1]}`, k]));
      const faceOf = new Map([...cube].map(([k, f]) => [f.sym, { k, f }]));
      for (const q of net) {
        const { f } = faceOf.get(q.sym)!;
        const right = where.get(`${q.x + 1},${q.y}`);
        const below = where.get(`${q.x},${q.y + 1}`);
        if (right) expect(vkey(f.u)).toBe(right);
        if (below) expect(vkey(f.v)).toBe(below);
      }
    }
  });
  it("painting a cube onto any net folds back to the same cube", () => {
    const nets = allNets();
    const base: Net = nets[0]!.map(([x, y], i) => ({ x, y, sym: 6 + i, turn: i % 4 }));
    const cube = fold(base);
    for (let k = 0; k < 40; k++) {
      const shape = nets[(k * 7) % nets.length]!;
      const net = paint(cube, shape, ROTATIONS[k % 24]!);
      for (const d of ROTATIONS) expect(canShow(fold(net), view(cube, d))).toBe(true);
    }
  });
  it("every round has exactly one net that folds into the cube", () => {
    for (let s = 0; s < 30; s++) {
      const rounds = createRounds(`s${s}`);
      expect(rounds).toHaveLength(ROUNDS);
      for (const r of rounds) {
        const ok = r.options.map((n) => canShow(fold(n), r.shown));
        expect(ok.filter(Boolean)).toHaveLength(1);
        expect(ok[r.correct]).toBe(true);
        for (const n of r.options) expect(isNet(n.map((q) => [q.x, q.y]))).toBe(true);
      }
    }
  });
});
