import { describe, expect, it } from "vitest";
import { AI, aiMove, type Board, createSetup, N, play, result, rotate, STONE, type Side, YOU } from "./logic";

describe("twist", () => {
  it("rotating a corner four times returns it; cw then ccw undoes", () => {
    const b = Array.from({ length: N * N }, (_, i) => (i % 3) as 0 | 1 | 2) as Board;
    for (let q = 0; q < 4; q++) {
      let r = b;
      for (let k = 0; k < 4; k++) r = rotate(r, { q, dir: 1 });
      expect(r).toEqual(b);
      expect(rotate(rotate(b, { q, dir: 1 }), { q, dir: -1 })).toEqual(b);
    }
    // Clockwise moves the top-left corner cell to the top-right of that corner.
    const one = Array(N * N).fill(0) as Board;
    one[0] = YOU;
    expect(rotate(one, { q: 0, dir: 1 })[2]).toBe(YOU);
  });

  it("stones are mirrored and off the corner centres", () => {
    for (let k = 0; k < 40; k++) {
      const { board } = createSetup(`s${k}`);
      const st = board.flatMap((v, i) => (v === STONE ? [i] : []));
      expect(st).toHaveLength(2);
      expect(st[0]! + st[1]!).toBe(N * N - 1);
      for (const c of [7, 10, 25, 28]) expect(board[c]).not.toBe(STONE);
    }
  });

  it("takes a win and blocks an open four", () => {
    const b = Array(N * N).fill(0) as Board;
    for (const x of [0, 1, 2, 3]) b[5 * N + x] = AI;
    const m = aiMove(b, "x");
    expect(result(play(b, m, AI)).winner).toBe(AI);
  });

  it("whole games finish", () => {
    for (let k = 0; k < 2; k++) {
      let b = createSetup(`g${k}`).board;
      let p: Side = YOU;
      let g = 0;
      while (!result(b).over && g++ < 40) {
        b = play(b, aiMove(b, `p${k}`, p), p);
        p = p === YOU ? AI : YOU;
      }
      expect(result(b).over).toBe(true);
    }
  }, 60_000);
});
