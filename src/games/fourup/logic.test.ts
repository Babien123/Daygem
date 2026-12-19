import { describe, expect, it } from "vitest";
import { AI, aiMove, type Board, COLS, createSetup, drop, isOver, legalCols, scoreGame, STONE, type Side, winLine, YOU } from "./logic";

function playOut(seed: string, you: (b: Board) => number): Board {
  let b = createSetup(seed).board;
  let p: Side = YOU;
  while (!isOver(b)) {
    const c = p === YOU ? you(b) : aiMove(b, seed);
    b = drop(b, c, p).board;
    p = p === YOU ? AI : YOU;
  }
  return b;
}

describe("fourup", () => {
  it("stones are mirrored and never float", () => {
    for (let k = 0; k < 40; k++) {
      const { board } = createSetup(`s${k}`);
      for (let i = 0; i < board.length; i++) {
        if (board[i] !== STONE) continue;
        const c = i % COLS;
        const r = Math.floor(i / COLS);
        if (r > 0) expect(board[(r - 1) * COLS + c]).toBe(STONE);
        expect(board[r * COLS + (COLS - 1 - c)]).toBe(STONE);
      }
    }
  });

  it("the computer takes a win and blocks a three", () => {
    let b = createSetup("x").board.map((v) => (v === STONE ? 0 : v)) as Board;
    for (const c of [0, 1, 2]) b = drop(b, c, AI).board;
    expect(aiMove(b, "x")).toBe(3);
    let b2 = Array(42).fill(0) as Board;
    for (const c of [2, 3, 4]) b2 = drop(b2, c, YOU).board;
    expect([1, 5]).toContain(aiMove(b2, "x"));
  });

  it("beats a random player and loses to a deeper search", () => {
    let wins = 0;
    for (let k = 0; k < 6; k++) {
      const b = playOut(`r${k}`, (bb) => {
        const cols = legalCols(bb);
        return cols[(k * 7 + bb.filter(Boolean).length * 3) % cols.length]!;
      });
      if (winLine(b)?.side === AI) wins++;
    }
    expect(wins).toBe(6);
    let human = 0;
    for (let k = 0; k < 4; k++) {
      const b = playOut(`d${k}`, (bb) => aiMove(bb, `h${k}`, 7, YOU));
      if (scoreGame(b).result !== "loss") human++;
    }
    expect(human).toBeGreaterThan(0);
  }, 60_000);

  it("scores a win above a draw above a loss", () => {
    let b = Array(42).fill(0) as Board;
    for (const c of [0, 1, 2, 3]) b = drop(b, c, YOU).board;
    expect(scoreGame(b).result).toBe("win");
    expect(scoreGame(b).points).toBeGreaterThan(600);
  });
});
