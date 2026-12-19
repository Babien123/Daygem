import { describe, expect, it } from "vitest";
import { AI, aiMove, createSetup, isOver, legal, play, scoreGame, type State, YOU } from "./logic";

describe("nested", () => {
  it("the opening board is forced, then the square picks the next board", () => {
    const { state, opening } = createSetup("a");
    expect(legal(state).every((i) => Math.floor(i / 9) === opening)).toBe(true);
    const i = opening * 9 + 4;
    const next = play(state, i);
    expect(next.forced).toBe(4);
    expect(legal(next).every((k) => Math.floor(k / 9) === 4)).toBe(true);
  });

  it("winning a small board sends play anywhere when that board is the target", () => {
    let st: State = { ...createSetup("b").state, forced: 0 };
    st = { ...st, cells: st.cells.map((v, i) => (i === 0 || i === 1 ? YOU : v)) as State["cells"] };
    st = play(st, 2);
    expect(st.boards[0]).toBe(YOU);
    // next move is forced into board 2
    expect(st.forced).toBe(2);
  });

  it("games against the computer always finish, and it beats a careless player", () => {
    let aiWins = 0;
    for (let k = 0; k < 4; k++) {
      let st = createSetup(`g${k}`).state;
      while (!isOver(st)) st = play(st, st.turn === AI ? aiMove(st, "s") : legal(st)[0]!);
      const r = scoreGame(st);
      if (r.result === "loss") aiWins++;
      expect(r.points).toBeGreaterThanOrEqual(0);
    }
    expect(aiWins).toBeGreaterThanOrEqual(3);
  }, 60_000);
});
