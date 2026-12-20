import { describe, expect, it } from "vitest";
import { createRng } from "@/platform/rng";
import type { DifficultyId } from "@/platform/types";
import { AI, aiMove, colourOf, COLOURS, createSetup, gain, isOver, legalColours, majority, N, NONE, pick, ROCK, scoreGame, type State, winner, YOU } from "./logic";

type Player = (st: State) => number;
/** A newcomer: takes the colour that soaks up the most squares right now. */
const greedy: Player = (st) => legalColours(st).reduce((b, k) => (gain(st, k) > gain(st, b) ? k : b));
const random = (seed: string): Player => {
  const rng = createRng(seed);
  return (st) => rng.pick(legalColours(st));
};

function game(seed: string, you: Player, level: DifficultyId) {
  let st = createSetup(seed).state;
  while (!isOver(st)) st = pick(st, st.turn === YOU ? you(st) : aiMove(st, seed, level)).state;
  return st;
}

describe("spill", () => {
  it("builds a fair, symmetric, connected board", () => {
    for (let k = 0; k < 40; k++) {
      const { state } = createSetup(`s${k}`);
      expect(state.you).toBe(state.ai);
      expect(colourOf(state, YOU)).not.toBe(colourOf(state, AI));
      for (let i = 0; i < N * N; i++) expect(state.colour[i] === ROCK).toBe(state.colour[N * N - 1 - i] === ROCK);
      expect(state.total).toBe(state.colour.filter((c) => c !== ROCK).length);
      expect(state.total % 2).toBe(1);
    }
  });

  it("a pick recolours the patch and soaks up touching squares", () => {
    const st = createSetup("x").state;
    const k = legalColours(st)[0]!;
    const g = gain(st, k);
    const { state, added } = pick(st, k);
    expect(added.length).toBe(g);
    expect(state.you).toBe(st.you + g);
    expect(colourOf(state, YOU)).toBe(k);
    expect(state.turn).toBe(AI);
    for (let i = 0; i < N * N; i++) if (state.owner[i] === YOU) expect(state.colour[i]).toBe(k);
    // Never the own colour or the opponent's.
    expect(legalColours(state)).not.toContain(colourOf(state, AI));
    expect(legalColours(state)).not.toContain(k);
    expect(legalColours(state).length).toBe(COLOURS - 2);
  });

  it("games end with a majority and score sensibly", () => {
    const st = game("e", greedy, "easy");
    expect(isOver(st)).toBe(true);
    const w = winner(st);
    expect(w).not.toBeNull();
    if (w === YOU) expect(st.you).toBeGreaterThanOrEqual(majority(st));
    const o = scoreGame(st);
    expect(o.points).toBeGreaterThanOrEqual(0);
    expect(st.owner.filter((v) => v === NONE).length).toBe(st.total - st.you - st.ai + st.colour.filter((c) => c === ROCK).length);
  });

  it("levels: normal beats a greedy newcomer and random play", () => {
    const res: Record<string, number> = {};
    for (const lvl of ["easy", "normal", "hard"] as DifficultyId[]) {
      let w = 0;
      for (let k = 0; k < 12; k++) if (winner(game(`g${k}`, greedy, lvl)) === AI) w++;
      res[lvl] = w;
    }
    let rnd = 0;
    for (let k = 0; k < 6; k++) if (winner(game(`r${k}`, random(`r${k}`), "normal")) === AI) rnd++;
    console.log("spill vs greedy", res, "vs random", rnd);
    expect(rnd).toBe(6);
    expect(res.normal).toBeGreaterThanOrEqual(7);
    expect(res.normal).toBeLessThanOrEqual(11);
  }, 120_000);

  it("a move is quick", () => {
    let st = createSetup("t").state;
    let worst = 0;
    while (!isOver(st)) {
      const t0 = performance.now();
      const k = st.turn === AI ? aiMove(st, "t", "normal") : greedy(st);
      worst = Math.max(worst, performance.now() - t0);
      st = pick(st, k).state;
    }
    console.log("spill worst ms", worst.toFixed(1));
    expect(worst).toBeLessThan(120);
  });
});
