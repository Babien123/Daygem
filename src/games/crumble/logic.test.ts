import { describe, expect, it } from "vitest";
import { aiMove, createSetup, loser, move, movesFrom, N, type State } from "./logic";

describe("crumble", () => {
  it("setup is point-symmetric with six holes", () => {
    for (let k = 0; k < 40; k++) {
      const { state } = createSetup(`s${k}`);
      expect(state.you + state.ai).toBe(N * N - 1);
      expect(state.floor.filter((f) => !f)).toHaveLength(6);
      for (let i = 0; i < N * N; i++) expect(state.floor[i]).toBe(state.floor[N * N - 1 - i]);
      expect(state.floor[state.you]).toBe(true);
      expect(movesFrom(state, "you").length).toBeGreaterThan(5);
    }
  });

  it("queen moves stop at holes and the other piece", () => {
    const floor = Array(N * N).fill(true);
    floor[2] = false;
    const st: State = { floor, you: 0, ai: 3 * N, turn: "you" };
    const ms = movesFrom(st, "you");
    expect(ms).toContain(1);
    expect(ms).not.toContain(2);
    expect(ms).toContain(2 * N);
    expect(ms).not.toContain(3 * N);
  });

  it("the computer beats a random player and games end", () => {
    let wins = 0;
    for (let k = 0; k < 4; k++) {
      let st = createSetup(`g${k}`).state;
      let g = 0;
      while (!loser(st) && g++ < 100) {
        const ms = movesFrom(st, st.turn);
        st = move(st, st.turn === "ai" ? aiMove(st, "x", 4, 20000) : ms[(g * 5) % ms.length]!);
      }
      if (loser(st) === "you") wins++;
    }
    expect(wins).toBe(4);
  }, 60_000);
});
