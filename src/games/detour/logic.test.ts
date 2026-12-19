import { describe, expect, it } from "vitest";
import { aiMove, apply, blocked, canPlace, createSetup, distance, type Move, N, steps, type State, winner } from "./logic";

const base = (): State => ({ you: 6 * N + 3, ai: 3, walls: [], left: { you: 6, ai: 6 }, turn: "you" });

describe("detour", () => {
  it("walls block steps and can't seal a pawn in", () => {
    const st = base();
    const w = { x: 2, y: 5, o: "h" as const };
    expect(blocked([w], 6 * N + 3, 5 * N + 3)).toBe(true);
    expect(blocked([w], 6 * N + 2, 5 * N + 2)).toBe(true);
    expect(blocked([w], 6 * N + 4, 5 * N + 4)).toBe(false);
    // A full row of walls is impossible.
    let s2 = st;
    let placed = 0;
    for (const x of [0, 2, 4]) if (canPlace(s2, { x, y: 3, o: "h" })) ((s2 = { ...s2, walls: [...s2.walls, { x, y: 3, o: "h" }] }), placed++);
    expect(placed).toBe(3);
    // x=5 would close the last gap (columns 5-6 open, col 6 only).
    expect(canPlace(s2, { x: 5, y: 3, o: "h" })).toBe(false);
    expect(distance(s2.walls, s2.you, "you")).toBeLessThan(Infinity);
  });

  it("pawns jump over each other", () => {
    const st: State = { ...base(), you: 4 * N + 3, ai: 3 * N + 3 };
    expect(steps(st)).toContain(2 * N + 3);
  });

  it("setups are mirrored and open", () => {
    for (let k = 0; k < 40; k++) {
      const { state } = createSetup(`s${k}`);
      expect(state.walls.length).toBe(2);
      const [a, b] = state.walls;
      expect(a!.x + b!.x).toBe(N - 2);
      expect(a!.y + b!.y).toBe(N - 2);
    }
  });

  it("the computer beats a player who only walks straight", () => {
    let wins = 0;
    for (let k = 0; k < 3; k++) {
      let st = createSetup(`g${k}`).state;
      let g = 0;
      while (!winner(st) && g++ < 80) {
        let m: Move;
        if (st.turn === "ai") m = aiMove(st, "x", 2);
        else {
          const ss = steps(st);
          const best = ss.sort((a, b) => distance(st.walls, a, "you") - distance(st.walls, b, "you"))[0]!;
          m = { kind: "step", to: best };
        }
        st = apply(st, m);
      }
      if (winner(st) === "ai") wins++;
    }
    expect(wins).toBeGreaterThanOrEqual(2);
  }, 60_000);
});
