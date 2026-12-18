import { describe, expect, it } from "vitest";
import { AI_STORE, aiMove, createSetup, isOver, legal, move, scoreGame, type State, YOUR_STORE } from "./logic";

const total = (s: State) => s.pits.reduce((a, b) => a + b, 0);

describe("sow", () => {
  it("starts mirrored with 48 seeds", () => {
    for (let k = 0; k < 30; k++) {
      const { state } = createSetup(`k${k}`);
      expect(total(state)).toBe(48);
      for (let i = 0; i < 6; i++) expect(state.pits[i]).toBe(state.pits[7 + i]);
    }
  });

  it("last seed in your store gives an extra turn; captures take the opposite pit", () => {
    const st: State = { pits: [0, 0, 4, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0], turn: "you" };
    const r = move(st, 5);
    expect(r.extra).toBe(true);
    expect(r.state.turn).toBe("you");
    const st2: State = { pits: [1, 0, 0, 0, 0, 0, 0, 2, 3, 0, 0, 5, 0, 0], turn: "you" };
    const r2 = move(st2, 0);
    // lands in pit 1 (empty), opposite is 11 with 5 seeds
    expect(r2.capture).toEqual({ from: 1, opposite: 11, seeds: 6 });
    expect(r2.state.pits[YOUR_STORE]).toBe(6);
  });

  it("seeds are conserved and the game always ends", () => {
    for (let k = 0; k < 6; k++) {
      let st = createSetup(`g${k}`).state;
      let guard = 0;
      while (!isOver(st) && guard++ < 400) {
        const m = st.turn === "ai" ? aiMove(st, "x", 3) : legal(st)[(guard * 5) % legal(st).length]!;
        st = move(st, m).state;
        expect(total(st)).toBe(48);
      }
      expect(isOver(st)).toBe(true);
      expect(st.pits[YOUR_STORE]! + st.pits[AI_STORE]!).toBe(48);
    }
  });

  it("the computer beats a careless player, and a deeper search can beat it", () => {
    let aiWins = 0;
    let humanOk = 0;
    for (let k = 0; k < 4; k++) {
      let st = createSetup(`c${k}`).state;
      while (!isOver(st)) st = move(st, st.turn === "ai" ? aiMove(st, "s") : legal(st)[0]!).state;
      if (scoreGame(st).result === "loss") aiWins++;
      // A "human" that searches deeper, from the other side.
      let st2 = createSetup(`c${k}`).state;
      while (!isOver(st2)) {
        if (st2.turn === "ai") st2 = move(st2, aiMove(st2, "s")).state;
        else {
          const flipped: State = { pits: [...st2.pits.slice(7), ...st2.pits.slice(0, 7)], turn: "ai" };
          const m = aiMove(flipped, "h", 9);
          st2 = move(st2, m - 7).state;
        }
      }
      if (scoreGame(st2).result !== "loss") humanOk++;
    }
    expect(aiWins).toBe(4);
    expect(humanOk).toBeGreaterThan(0);
  }, 60_000);
});
