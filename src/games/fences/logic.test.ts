import { describe, expect, it } from "vitest";
import { createRng } from "@/platform/rng";
import { AI, aiMove, BOXES, createBoard, draw, EDGE_BOXES, EDGES, giveaway, hEdge, isOver, isSafe, openEdges, scoreGame, type State, sides, vEdge, YOU } from "./logic";

function playOut(seed: string, you: (st: State) => number) {
  let st = createBoard(seed);
  let turn: 1 | 2 = YOU;
  while (!isOver(st)) {
    const e = turn === YOU ? you(st) : aiMove(st, seed);
    const r = draw(st, e, turn);
    st = r.state;
    if (!r.closed.length) turn = turn === YOU ? AI : YOU;
  }
  return scoreGame(st);
}

/** A tidy player: closes plots, plays safe fences, then opens the smallest chain (no seeded randomness). */
function careful(st: State): number {
  const open = openEdges(st);
  const closing = open.find((e) => EDGE_BOXES[e]!.some((b) => sides(st, b) === 3));
  if (closing !== undefined) return closing;
  const safe = open.filter((e) => isSafe(st, e));
  if (safe.length) return safe[safe.length >> 1]!;
  return open.reduce((a, b) => (giveaway(st, a) <= giveaway(st, b) ? a : b));
}

describe("fences", () => {
  it("maps edges to plots", () => {
    expect(EDGES).toBe(40);
    expect(EDGE_BOXES[hEdge(0, 0)]).toEqual([0]);
    expect(EDGE_BOXES[vEdge(1, 2)]).toEqual([5, 6]);
    expect(EDGE_BOXES.every((b) => b.length === 1 || b.length === 2)).toBe(true);
  });
  it("claims a plot on the fourth side and keeps both plots of a double", () => {
    let st: State = { edges: Array(EDGES).fill(false), boxes: Array(BOXES).fill(0) };
    for (const e of [hEdge(0, 0), hEdge(1, 0), vEdge(0, 0), hEdge(0, 1), hEdge(1, 1), vEdge(0, 2)]) st = draw(st, e, AI).state;
    const r = draw(st, vEdge(0, 1), YOU);
    expect(r.closed).toEqual([0, 1]);
    expect(r.state.boxes.slice(0, 2)).toEqual([YOU, YOU]);
    expect(() => draw(r.state, vEdge(0, 1), YOU)).toThrow();
  });
  it("seeds a few starting fences that never give a plot away", () => {
    for (let s = 0; s < 40; s++) {
      const st = createBoard(`d${s}`);
      expect(createBoard(`d${s}`)).toEqual(st);
      const n = st.edges.filter(Boolean).length;
      expect(n).toBeGreaterThanOrEqual(4);
      expect(n).toBeLessThanOrEqual(6);
      for (let b = 0; b < BOXES; b++) expect(sides(st, b)).toBeLessThanOrEqual(1);
    }
  });
  it("the computer grabs free plots and avoids handing them over", () => {
    let st = createBoard("x");
    for (const e of [hEdge(2, 2), vEdge(2, 2), vEdge(2, 3)]) if (!st.edges[e]) st = draw(st, e, YOU).state;
    if (!st.edges[hEdge(3, 2)] && sides(st, 10) === 3) expect(EDGE_BOXES[aiMove(st, "x")]!).toContain(10);
    const fresh = createBoard("y");
    expect(isSafe(fresh, aiMove(fresh, "y"))).toBe(true);
    expect(giveaway(fresh, aiMove(fresh, "y"))).toBe(0);
  });
  it("beats a random player, and every game ends with all 16 plots claimed", () => {
    let wins = 0;
    for (let s = 0; s < 20; s++) {
      const rng = createRng(`r${s}`);
      const o = playOut(`g${s}`, (st) => rng.pick(openEdges(st)));
      expect(o.you + o.ai).toBe(BOXES);
      if (o.result === "loss") wins++;
    }
    expect(wins).toBeGreaterThanOrEqual(17);
  });
  it("a careful player can win", () => {
    let wins = 0;
    for (let s = 0; s < 20; s++) if (playOut(`e${s}`, careful).result !== "loss") wins++;
    expect(wins).toBeGreaterThanOrEqual(4);
  });
  it("scores plots plus a win bonus", () => {
    const st: State = { edges: Array(EDGES).fill(true), boxes: [...Array(10).fill(YOU), ...Array(6).fill(AI)] };
    expect(scoreGame(st)).toMatchObject({ result: "win", points: 900 });
  });
});
