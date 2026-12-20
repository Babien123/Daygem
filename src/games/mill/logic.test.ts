import { describe, expect, it } from "vitest";
import { createRng } from "@/platform/rng";
import type { DifficultyId } from "@/platform/types";
import { ADJ, AI, aiMove, apply, closesMill, count, createSetup, EMPTY, legalMoves, MILLS, type Move, POINTS, QUIET_LIMIT, result, scoreGame, type State, takeable, YOU } from "./logic";

type Player = (st: State) => Move;
/** A newcomer: closes a mill when it can, blocks the computer's open two, else plays at random. */
const newcomer = (seed: string): Player => {
  const rng = createRng(seed);
  return (st) => {
    const ms = legalMoves(st);
    const mill = ms.filter((m) => m.take >= 0);
    if (mill.length) return rng.pick(mill);
    const block = ms.filter((m) => closesMill(st.board, -1, m.to, AI));
    if (block.length && rng.next() < 0.8) return rng.pick(block);
    return rng.pick(ms);
  };
};
const random = (seed: string): Player => {
  const rng = createRng(seed);
  return (st) => rng.pick(legalMoves(st));
};

function game(seed: string, you: Player, level: DifficultyId) {
  let st = createSetup(seed).state;
  for (let k = 0; k < 400 && result(st) === null; k++) st = apply(st, st.turn === YOU ? you(st) : aiMove(st, seed, level)!);
  return result(st);
}

describe("mill", () => {
  it("has a sound board", () => {
    expect(MILLS).toHaveLength(8);
    for (let i = 0; i < POINTS; i++) for (const j of ADJ[i]!) expect(ADJ[j]).toContain(i);
    expect(ADJ.reduce((n, a) => n + a.length, 0) / 2).toBe(20);
  });

  it("placing a mill takes a piece, never one in a mill if another is free", () => {
    let st = createSetup("a").state;
    // YOU 0, AI 8, YOU 1, AI 9, YOU 2 closes 0-1-2.
    for (const to of [0, 8, 1, 9]) st = apply(st, { from: -1, to, take: -1 });
    const ms = legalMoves(st).filter((m) => m.to === 2);
    expect(ms.map((m) => m.take).sort()).toEqual([8, 9]);
    st = apply(st, ms[0]!);
    expect(count(st, AI)).toBe(5);
    // Pieces in a mill are protected while others are free.
    const b = Array(POINTS).fill(EMPTY);
    b[0] = b[1] = b[2] = AI;
    b[5] = AI;
    expect(takeable(b, AI)).toEqual([5]);
    b[5] = EMPTY;
    expect(takeable(b, AI)).toEqual([0, 1, 2]);
  });

  it("ends on two pieces, on a blocked side, and draws when quiet", () => {
    const st: State = { board: Array(POINTS).fill(EMPTY), hand: { [YOU]: 0, [AI]: 0 }, turn: YOU, quiet: 0 };
    st.board[0] = st.board[1] = st.board[4] = YOU;
    st.board[10] = st.board[12] = AI;
    expect(result(st)).toBe(YOU);
    // Blocked: AI on 0 hemmed in by YOU on 1 and 7.
    const bl: State = { ...st, board: Array(POINTS).fill(EMPTY), turn: AI };
    bl.board[0] = AI;
    bl.board[2] = AI;
    bl.board[4] = AI;
    for (const j of [1, 7, 3, 5]) bl.board[j] = YOU;
    expect(result(bl)).toBe(YOU);
    expect(result({ ...bl, turn: YOU, quiet: QUIET_LIMIT })).toBe("draw");
    expect(scoreGame({ ...bl, turn: YOU, quiet: QUIET_LIMIT }, 20).points).toBe(400);
  });

  it("the computer closes a mill and blocks yours", () => {
    let st = createSetup("b").state;
    for (const to of [0, 8, 1]) st = apply(st, { from: -1, to, take: -1 });
    // AI to move; YOU threatens 2.
    expect(aiMove(st, "x")!.to).toBe(2);
  });

  it("levels: normal beats newcomers most of the time", () => {
    const res: Record<string, string> = {};
    for (const lvl of ["easy", "normal"] as DifficultyId[]) {
      let w = 0;
      let dr = 0;
      for (let k = 0; k < 12; k++) {
        const r = game(`g${k}`, newcomer(`n${k}`), lvl);
        if (r === AI) w++;
        if (r === "draw") dr++;
      }
      res[lvl] = `${w} wins ${dr} draws /12`;
      if (lvl === "normal") expect(w).toBeGreaterThanOrEqual(8);
    }
    let rnd = 0;
    for (let k = 0; k < 6; k++) if (game(`r${k}`, random(`r${k}`), "normal") === AI) rnd++;
    console.log("mill vs newcomer", res, "vs random /6", rnd);
    expect(rnd).toBeGreaterThanOrEqual(5);
  }, 120_000);

  it("a move is quick", () => {
    let st = createSetup("t").state;
    let worst = 0;
    for (let k = 0; k < 60 && result(st) === null; k++) {
      const t0 = performance.now();
      const m = aiMove(st, "t", "normal")!;
      worst = Math.max(worst, performance.now() - t0);
      st = apply(st, m);
    }
    console.log("mill worst ms", worst.toFixed(1));
    expect(worst).toBeLessThan(150);
  });
});
