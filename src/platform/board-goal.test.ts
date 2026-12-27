import { describe, expect, it } from "vitest";
import { boardGoal } from "./board-goal";

const row = (rank: number, score: number, you = false) => ({ rank, name: `P${rank}`, score, ...(you ? { you: true as const } : {}) });

describe("boardGoal", () => {
  it("says how far the next place is", () => {
    const rows = [row(1, 900), row(2, 800), row(3, 700), row(4, 360, true)];
    expect(boardGoal({ players: 4, top: rows, near: rows, me: rows[3]!, range: "day" })).toEqual({ tag: "#4 today", line: "340 points to 3rd place", lead: false });
  });
  it("skips players level with you, and uses the singular", () => {
    const rows = [row(1, 501), row(2, 500), row(2, 500, true)];
    expect(boardGoal({ players: 3, top: rows, near: rows, me: rows[2]!, range: "all" })).toMatchObject({ tag: "#2 all time", line: "1 point to 1st place" });
  });
  it("tells the leader by how much", () => {
    const rows = [row(1, 900, true), row(2, 780)];
    expect(boardGoal({ players: 2, top: rows, near: rows, me: rows[0]! })).toMatchObject({ line: "You lead by 120 points", lead: true });
    expect(boardGoal({ players: 1, top: rows.slice(0, 1), near: rows.slice(0, 1), me: rows[0]! }).line).toBe("Only you so far");
    const tied = [row(1, 900, true), row(1, 900)];
    expect(boardGoal({ players: 2, top: tied, near: tied, me: tied[0]! }).line).toBe("Level at the top");
  });
  it("gives a newcomer a score to beat", () => {
    const rows = [row(1, 1314), row(2, 1134), row(3, 1101)];
    expect(boardGoal({ players: 13, top: rows, me: null })).toEqual({ tag: "13 players", line: "Beat 1,101 to reach the top 3", lead: false });
    expect(boardGoal({ players: 1, top: rows.slice(0, 1), me: null })).toMatchObject({ tag: "1 player", line: "Beat 1,314 to take 1st place" });
  });
  it("invites the first player", () => {
    expect(boardGoal({ players: 0, top: [], me: null })).toEqual({ tag: "", line: "No scores yet. Be the first", lead: false });
  });
});
