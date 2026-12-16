import { describe, expect, it } from "vitest";
import { createRng } from "@/platform/rng";
import { AI, aiMove, bestMove, type Board, count, createSetup, flipsFor, isOver, legalMoves, N, play, ROCK, scoreGame, YOU } from "./logic";

function playOut(seed: string, pickYou: (b: Board, moves: number[]) => number) {
  let { board } = createSetup(seed);
  let turn: 1 | 2 = YOU;
  let guard = 0;
  while (!isOver(board) && guard++ < 80) {
    const moves = legalMoves(board, turn);
    if (moves.length) {
      const m = turn === YOU ? pickYou(board, moves) : aiMove(board, seed)!;
      board = play(board, m, turn).board;
    }
    turn = turn === YOU ? AI : YOU;
  }
  return scoreGame(board);
}

describe("turncoat", () => {
  it("sets up a symmetric daily board with two edge rocks", () => {
    for (let s = 0; s < 50; s++) {
      const { board, rocks } = createSetup(`d${s}`);
      expect(createSetup(`d${s}`).board).toEqual(board);
      expect(rocks).toHaveLength(2);
      expect(rocks[0]! + rocks[1]!).toBe(N * N - 1);
      expect(board.filter((c) => c === ROCK)).toHaveLength(2);
      expect(count(board)).toMatchObject({ you: 2, ai: 2 });
      expect(legalMoves(board, YOU).length).toBe(4);
    }
  });
  it("flips whole lines and stops at rocks", () => {
    const b: Board = Array(N * N).fill(0);
    b[0] = YOU;
    b[1] = AI;
    b[2] = AI;
    expect(flipsFor(b, 3, YOU)).toEqual([2, 1]);
    b[0] = ROCK;
    expect(flipsFor(b, 3, YOU)).toEqual([]);
    expect(() => play(b, 3, YOU)).toThrow();
  });
  it("the computer beats a random player nearly always", () => {
    let wins = 0;
    for (let s = 0; s < 20; s++) {
      const rng = createRng(`r${s}`);
      if (playOut(`g${s}`, (_b, m) => rng.pick(m)).result === "loss") wins++;
    }
    expect(wins).toBeGreaterThanOrEqual(17);
  });
  it("but a stronger player wins, so the game is beatable", () => {
    // Stand-in for a thoughtful human: four plies of look-ahead and a longer exact endgame.
    let wins = 0;
    for (let s = 0; s < 8; s++) if (playOut(`h${s}`, (b) => bestMove(b, YOU, "p", 4, 9)!).result === "win") wins++;
    expect(wins).toBeGreaterThanOrEqual(5);
  });
  it("scores wins by margin and losses by discs held", () => {
    const b: Board = Array(N * N).fill(0);
    b.fill(YOU, 0, 20);
    b.fill(AI, 20, 34);
    expect(scoreGame(b)).toMatchObject({ result: "win", points: 600 + 40 * 6 });
    b.fill(AI, 0, 10);
    expect(scoreGame(b)).toMatchObject({ result: "loss", points: 150 });
  });
  it("thinks fast enough to feel instant", () => {
    const { board } = createSetup("perf");
    const t = performance.now();
    aiMove(play(board, legalMoves(board, YOU)[0]!, YOU).board, "perf");
    expect(performance.now() - t).toBeLessThan(250);
  });
});
