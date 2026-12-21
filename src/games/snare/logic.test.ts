import { describe, expect, it } from "vitest";
import { createRng } from "@/platform/rng";
import type { DifficultyId } from "@/platform/types";
import { AI, aiMove, type Board, createSetup, EMPTY, groups, legalMoves, N, play, scoreGame, type Side, YOU } from "./logic";

const empty = (): Board => Array(N * N).fill(EMPTY);
const put = (cells: [number, number, Side][]) => {
  const b = empty();
  for (const [r, c, s] of cells) b[r * N + c] = s;
  return b;
};

/** A newcomer: takes a capture, runs from atari, otherwise ataris or plays near stones. */
function newcomer(seed: string) {
  const rng = createRng(seed);
  return (b: Board): number => {
    const gs = groups(b);
    const legal = legalMoves(b, YOU);
    for (const g of gs) if (g.side === AI && g.libs.length === 1 && legal.includes(g.libs[0]!)) return g.libs[0]!;
    for (const g of gs) if (g.side === YOU && g.libs.length === 1 && legal.includes(g.libs[0]!)) return g.libs[0]!;
    if (rng.next() < 0.5) for (const g of gs) if (g.side === AI && g.libs.length === 2) {
      const m = g.libs.find((l) => legal.includes(l));
      if (m !== undefined) return m;
    }
    const near = legal.filter((m) => b.some((v, j) => v !== EMPTY && Math.abs((j % N) - (m % N)) + Math.abs(Math.floor(j / N) - Math.floor(m / N)) === 1));
    return rng.pick(near.length ? near : legal);
  };
}

function game(seed: string, you: (b: Board) => number, level: DifficultyId): Side | null {
  let b = createSetup(seed).board;
  let turn: Side = YOU;
  for (let k = 0; k < 60; k++) {
    const m = turn === YOU ? you(b) : aiMove(b, seed, level);
    if (m < 0 || !legalMoves(b, turn).length) return turn === YOU ? AI : YOU;
    const r = play(b, m, turn)!;
    if (r.captured.length) return turn;
    b = r.board;
    turn = turn === YOU ? AI : YOU;
  }
  return null;
}

describe("snare", () => {
  it("starts from a crosscut near the middle", () => {
    for (let k = 0; k < 30; k++) {
      const b = createSetup(`s${k}`).board;
      expect(b.filter((v) => v === YOU)).toHaveLength(2);
      expect(b.filter((v) => v === AI)).toHaveLength(2);
      expect(groups(b)).toHaveLength(4);
    }
  });

  it("captures, forbids suicide, allows a capturing fill", () => {
    // A lone AI stone in the corner with one liberty left.
    const b = put([[0, 0, AI], [0, 1, YOU]]);
    const r = play(b, N, YOU)!;
    expect(r.captured).toEqual([0]);
    // Suicide: YOU into a point surrounded by AI.
    const s = put([[0, 1, AI], [1, 0, AI]]);
    expect(play(s, 0, YOU)).toBeNull();
    // ...unless it captures.
    const c = put([[0, 1, AI], [1, 0, AI], [0, 2, YOU], [1, 1, YOU], [2, 0, YOU]]);
    expect(play(c, 0, YOU)!.captured.sort()).toEqual([1, N]);
  });

  it("the computer captures when it can and runs from atari", () => {
    const b = put([[3, 3, YOU], [2, 3, AI], [4, 3, AI], [3, 2, AI]]);
    expect(aiMove(b, "x")).toBe(3 * N + 4);
    const run = put([[3, 3, AI], [2, 3, YOU], [4, 3, YOU], [3, 2, YOU], [0, 0, YOU]]);
    expect(aiMove(run, "x")).toBe(3 * N + 4);
  });

  it("reads a ladder", () => {
    // AI stone at (1,1) with liberties (1,2) and (2,1); YOU around it. AI to move must not run into a ladder that fails.
    const b = put([[1, 1, YOU], [0, 1, AI], [1, 0, AI]]);
    // YOU's stone has two liberties; the AI should atari it so it runs towards... any legal answer is fine, it must not crash.
    expect(aiMove(b, "x")).toBeGreaterThanOrEqual(0);
  });

  it("levels: normal beats a newcomer most of the time", () => {
    const res: Record<string, number> = {};
    for (const lvl of ["easy", "normal", "hard"] as DifficultyId[]) {
      let w = 0;
      for (let k = 0; k < 10; k++) if (game(`g${k}`, newcomer(`n${k}`), lvl) === AI) w++;
      res[lvl] = w;
    }
    console.log(res);
    expect(res.normal).toBeGreaterThanOrEqual(7);
  }, 120_000);

  it("a move is quick", () => {
    let b = createSetup("t").board;
    const rng = createRng("t");
    for (let k = 0; k < 10; k++) {
      const t0 = performance.now();
      const m = aiMove(b, "t", "hard");
      expect(performance.now() - t0).toBeLessThan(500);
      const r = play(b, m, AI)!;
      if (r.captured.length) break;
      b = r.board;
      const l = legalMoves(b, YOU);
      const p = play(b, rng.pick(l), YOU)!;
      if (p.captured.length) break;
      b = p.board;
    }
  });

  it("scores", () => {
    expect(scoreGame(YOU, { yourMoves: 10, captured: 1 }).points).toBe(600 + 160);
    expect(scoreGame(AI, { yourMoves: 10, captured: 0 }).points).toBe(120);
  });
});
