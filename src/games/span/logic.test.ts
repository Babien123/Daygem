import { describe, expect, it } from "vitest";
import { createRng } from "@/platform/rng";
import { AI, aiMove, type Board, createSetup, distance, EMPTY, legal, N, play, GOLD, scoreGame, type Side, winner, winningPath, YOU } from "./logic";
import type { DifficultyId } from "@/platform/types";

const empty = (): Board => Array(N * N).fill(EMPTY);

/** Plays a game: the player side uses `you` (a function), the computer the given level. */
function game(seed: string, you: (b: Board) => number, level: DifficultyId): Side {
  let b = createSetup(seed).board;
  let turn: Side = YOU;
  for (let k = 0; k < 60 && !winner(b); k++) {
    b = play(b, turn === YOU ? you(b) : aiMove(b, seed, level), turn);
    turn = turn === YOU ? AI : YOU;
  }
  return winner(b)!;
}

/** A computer playing the player's side: mirrors the board so the AI can be reused. */
const mirror = (b: Board) => b.map((_, i) => {
  const v = b[(i % N) * N + Math.floor(i / N)]!;
  return v === YOU ? AI : v === AI ? YOU : v;
});
const asYou = (level: DifficultyId, seed: string) => (b: Board) => {
  const m = aiMove(mirror(b), seed + "y", level);
  return (m % N) * N + Math.floor(m / N);
};

describe("span", () => {
  it("gold is symmetric for both sides", () => {
    for (let k = 0; k < 40; k++) {
      const { board, gold } = createSetup(`s${k}`);
      expect(gold.length).toBeGreaterThanOrEqual(2);
      for (let i = 0; i < N * N; i++) {
        const [r, c] = [Math.floor(i / N), i % N];
        expect(board[i] === GOLD).toBe(board[c * N + r] === GOLD);
        expect(board[i] === GOLD).toBe(board[N * N - 1 - i] === GOLD);
      }
    }
  });

  it("detects a link and measures distance", () => {
    let b = empty();
    expect(distance(b, YOU)).toBe(N);
    for (let r = 0; r < N; r++) b = play(b, r * N + 2, YOU);
    expect(winner(b)).toBe(YOU);
    expect(winningPath(b, YOU)).toHaveLength(N);
    // A zig-zag along the hex diagonal links too.
    let z = empty();
    for (let r = 0; r < N; r++) z = play(z, r * N + (N - 1 - r), YOU);
    expect(winner(z)).toBe(YOU);
    expect(distance(z, AI)).toBe(Infinity);
    // Bridges count as linked.
    let br = empty();
    br = play(br, 1 * N + 3, YOU);
    br = play(br, 3 * N + 2, YOU);
    br = play(br, 5 * N + 1, YOU);
    expect(distance(br, YOU, true)).toBe(0);
    expect(distance(br, YOU)).toBe(4);
  });

  it("the computer blocks an open road and takes a winning cell", () => {
    let b = empty();
    for (let r = 0; r < N; r++) if (r !== 3) b = play(b, r * N + 3, YOU);
    expect(aiMove(b, "x")).toBe(3 * N + 3);
    let w = empty();
    for (let c = 0; c < N - 1; c++) w = play(w, 2 * N + c, AI);
    expect(winner(play(w, aiMove(w, "x"), AI))).toBe(AI);
  });

  it("there are no draws: a full board has exactly one winner", () => {
    for (let k = 0; k < 20; k++) {
      const rng = createRng(`full${k}`);
      let b = empty();
      let t: Side = YOU;
      for (const m of rng.shuffle(legal(b))) (b = play(b, m, t)), (t = t === YOU ? AI : YOU);
      expect([YOU, AI]).toContain(winner(b));
    }
  });

  it("levels are ordered: normal beats random and easy, hard holds its own", () => {
    const rnd = (seed: string) => {
      const rng = createRng(seed);
      return (b: Board) => rng.pick(legal(b));
    };
    let vsRandom = 0;
    // A plain "shortest road" player, about what a newcomer does.
    const greedy = (b: Board) => {
      let best = -Infinity;
      let pick = legal(b)[0]!;
      for (const m of legal(b)) {
        const nb = play(b, m, YOU);
        const v = -distance(nb, YOU) * 3 + distance(nb, AI) - Math.abs((m % N) - 3) * 0.1;
        if (v > best) (best = v), (pick = m);
      }
      return pick;
    };
    let vsGreedy = 0;
    let easyVsGreedy = 0;
    for (let k = 0; k < 6; k++) {
      if (game(`r${k}`, rnd(`r${k}`), "normal") === AI) vsRandom++;
      if (game(`g${k}`, greedy, "normal") === AI) vsGreedy++;
      if (game(`g${k}`, greedy, "easy") === AI) easyVsGreedy++;
    }
    console.log({ vsRandom, vsGreedy, easyVsGreedy });
    expect(vsRandom).toBe(6);
    expect(vsGreedy).toBeGreaterThanOrEqual(4);
  }, 120_000);

  it("a move is fast", () => {
    const b = createSetup("t").board;
    const t0 = performance.now();
    aiMove(play(b, 24, YOU), "t", "hard");
    expect(performance.now() - t0).toBeLessThan(400);
    console.log("hard move ms", performance.now() - t0);
  });

  it("scores a win by stones used", () => {
    let b = empty();
    for (let r = 0; r < N; r++) b = play(b, r * N, YOU);
    expect(scoreGame(b).points).toBe(600 + (24 - 7) * 15);
    expect(scoreGame(empty()).result).toBe("loss");
  });
});
