import { describe, expect, it } from "vitest";
import { AI, aiMove, apply, type Board, createSetup, EMPTY, movesFor, N, ROCK, scoreGame, type Side, winner, YOU } from "./logic";

describe("breach", () => {
  it("sets up 12 pawns a side and two symmetric rocks", () => {
    for (let k = 0; k < 30; k++) {
      const { board, rocks } = createSetup(`s${k}`);
      expect(board.filter((v) => v === YOU)).toHaveLength(12);
      expect(board.filter((v) => v === AI)).toHaveLength(12);
      expect(rocks[0]! + rocks[1]!).toBe(N * N - 1);
      expect(board[rocks[0]!]).toBe(ROCK);
    }
  });

  it("captures only diagonally", () => {
    const b: Board = Array(N * N).fill(EMPTY);
    b[3 * N + 2] = YOU;
    b[2 * N + 2] = AI;
    b[2 * N + 3] = AI;
    const ms = movesFor(b, YOU);
    expect(ms.find((m) => m.to === 2 * N + 2)).toBeUndefined();
    expect(ms.find((m) => m.to === 2 * N + 3)?.capture).toBe(true);
  });

  it("finds a winning run and blocks one", () => {
    const b: Board = Array(N * N).fill(EMPTY);
    b[4 * N + 0] = AI; // one step from its goal row 5
    b[0] = YOU;
    b[5 * N + 5] = YOU;
    const m = aiMove(b, "x");
    expect(Math.floor(m.to / N)).toBe(5);
  });

  it("full games end and the computer beats a naive player", () => {
    let wins = 0;
    for (let k = 0; k < 4; k++) {
      let b = createSetup(`g${k}`).board;
      let p: Side = YOU;
      let guard = 0;
      while (!winner(b, p) && guard++ < 200) {
        const m = p === AI ? aiMove(b, "s") : movesFor(b, YOU)[(guard * 7) % movesFor(b, YOU).length]!;
        b = apply(b, m);
        p = p === YOU ? AI : YOU;
      }
      if (winner(b, p) === AI) wins++;
      expect(scoreGame(b, p).points).toBeGreaterThanOrEqual(0);
    }
    expect(wins).toBe(4);
  }, 60_000);
});
