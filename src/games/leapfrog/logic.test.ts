import { describe, expect, it } from "vitest";
import { createRng } from "@/platform/rng";
import type { DifficultyId } from "@/platform/types";
import { AI, aiMove, apply, type Board, count, createSetup, EMPTY, type Move, movesFor, N, scoreGame, type Side, YOU } from "./logic";

const empty = (): Board => Array(N * N).fill(EMPTY);
type Player = (b: Board) => Move;
/** A newcomer: takes the longest jump, otherwise the move that leaves the computer the fewest replies. */
const newcomer = (seed: string): Player => {
  const rng = createRng(seed);
  return (b) => {
    const ms = movesFor(b, YOU);
    if (rng.next() < 0.3) return rng.pick(ms);
    let best = ms[0]!;
    let bv = Infinity;
    for (const m of ms) {
      const v = movesFor(apply(b, m), AI).length - m.taken.length * 0.5;
      if (v < bv) (bv = v), (best = m);
    }
    return best;
  };
};
const random = (seed: string): Player => {
  const rng = createRng(seed);
  return (b) => rng.pick(movesFor(b, YOU));
};

function game(seed: string, you: Player, level: DifficultyId): Side {
  let b = createSetup(seed).board;
  let turn: Side = YOU;
  for (;;) {
    const ms = movesFor(b, turn);
    if (!ms.length) return turn === YOU ? AI : YOU;
    b = apply(b, turn === YOU ? you(b) : aiMove(b, seed, level)!);
    turn = turn === YOU ? AI : YOU;
  }
}

describe("leapfrog", () => {
  it("opens with two gaps in the middle and a checkerboard", () => {
    for (let k = 0; k < 20; k++) {
      const b = createSetup(`o${k}`).board;
      expect(b.filter((v) => v === EMPTY)).toHaveLength(2);
      expect(count(b, YOU)).toBe(17);
      expect(count(b, AI)).toBe(17);
      expect(movesFor(b, YOU).length).toBeGreaterThan(0);
    }
  });

  it("jumps capture and may chain in one direction", () => {
    const b = empty();
    b[0] = YOU;
    b[1] = AI;
    b[3] = AI;
    const ms = movesFor(b, YOU);
    expect(ms.map((m) => m.to).sort()).toEqual([2, 4]);
    const two = ms.find((m) => m.to === 4)!;
    expect(two.taken).toEqual([1, 3]);
    const after = apply(b, two);
    expect(after[4]).toBe(YOU);
    expect(after[1]).toBe(EMPTY);
    expect(after[3]).toBe(EMPTY);
    expect(after[0]).toBe(EMPTY);
    // No jumping over your own stone or into an occupied square.
    const c = empty();
    c[0] = YOU;
    c[1] = YOU;
    c[6] = AI;
    c[12] = AI;
    expect(movesFor(c, YOU)).toEqual([]);
  });

  it("the computer takes a winning jump and has none when stuck", () => {
    const b = empty();
    b[0] = AI;
    b[1] = YOU;
    // AI hops to 2; YOU then has no stone left: AI wins.
    expect(aiMove(b, "x")!.to).toBe(2);
    expect(aiMove(empty(), "x")).toBeNull();
  });

  it("levels: normal beats newcomers most of the time", () => {
    const res: Record<string, number> = {};
    for (const lvl of ["easy", "normal"] as DifficultyId[]) {
      let w = 0;
      for (let k = 0; k < 14; k++) if (game(`g${k}`, newcomer(`n${k}`), lvl) === AI) w++;
      res[lvl] = w;
    }
    let rnd = 0;
    for (let k = 0; k < 8; k++) if (game(`r${k}`, random(`r${k}`), "normal") === AI) rnd++;
    console.log("leapfrog vs newcomer /14", res, "vs random /8", rnd);
    expect(rnd).toBeGreaterThanOrEqual(7);
    expect(res.normal).toBeGreaterThanOrEqual(9);
  }, 120_000);

  it("a move is quick", () => {
    let b = createSetup("t").board;
    let turn: Side = YOU;
    let worst = 0;
    for (;;) {
      if (!movesFor(b, turn).length) break;
      const t0 = performance.now();
      const m = aiMove(b, "t", "normal", turn)!;
      worst = Math.max(worst, performance.now() - t0);
      b = apply(b, m);
      turn = turn === YOU ? AI : YOU;
    }
    console.log("leapfrog worst ms", worst.toFixed(1));
    expect(worst).toBeLessThan(150);
  });

  it("scores", () => {
    const b = empty();
    b[0] = YOU;
    expect(scoreGame(YOU, b, 10).points).toBe(600 + 15);
    expect(scoreGame(AI, b, 4).points).toBe(120);
  });
});
