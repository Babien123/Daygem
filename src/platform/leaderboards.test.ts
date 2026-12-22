import { beforeEach, describe, expect, it } from "vitest";
import { rangeDays } from "./board-range";
import { puzzleNumberFor } from "./daily";
import { dailyResult, resultsStore } from "./results-store";
import type { GameResult } from "./types";
import { isVariant, parseVariant, variantLabel, variantOf } from "./variant";

describe("board ranges", () => {
  const p = puzzleNumberFor("2027-02-17"); // a Wednesday
  it("a day, a Monday week, a calendar month, everything", () => {
    expect(rangeDays("day", p)).toEqual({ from: p, to: p });
    expect(rangeDays("week", p)).toEqual({ from: puzzleNumberFor("2027-02-15"), to: puzzleNumberFor("2027-02-21") });
    expect(rangeDays("month", p)).toEqual({ from: puzzleNumberFor("2027-02-01"), to: puzzleNumberFor("2027-02-28") });
    expect(rangeDays("all", p)).toBeNull();
  });
  it("the launch month starts before puzzle 1", () => {
    expect(rangeDays("month", 1)).toEqual({ from: -13, to: 17 });
  });
});

describe("variants", () => {
  const game = {
    difficulties: [{ id: "easy" as const, label: "Easy", blurb: "" }, { id: "normal" as const, label: "Normal", blurb: "" }, { id: "hard" as const, label: "Hard", blurb: "" }],
    themes: [{ id: "world", label: "World" }, { id: "europe", label: "Europe" }],
  };
  it("the standard game is the empty key, everything else is its own", () => {
    expect(variantOf(game, {})).toBe("");
    expect(variantOf(game, { difficulty: "normal", theme: "world" })).toBe("");
    expect(variantOf(game, { difficulty: "hard" })).toBe("hard");
    expect(variantOf(game, { theme: "europe" })).toBe("@europe");
    expect(variantOf(game, { difficulty: "easy", theme: "europe" })).toBe("easy@europe");
  });
  it("refuses what the game doesn't have", () => {
    expect(variantOf({}, { difficulty: "hard" })).toBeNull();
    expect(variantOf(game, { theme: "mars" })).toBeNull();
    expect(variantOf(game, { difficulty: 3 })).toBeNull();
    for (const v of ["", "hard", "@europe", "easy@europe"]) expect(isVariant(game, v), v).toBe(true);
    for (const v of ["normal", "@world", "@mars", "hard@", "hard@europe@x", 5]) expect(isVariant(game, v), String(v)).toBe(false);
  });
  it("reads back and has a label", () => {
    expect(parseVariant("hard@europe")).toEqual({ difficulty: "hard", theme: "europe" });
    expect(parseVariant("")).toEqual({ difficulty: "normal" });
    expect(variantLabel(game, "hard@europe")).toBe("Hard · Europe");
    expect(variantLabel(game, "")).toBeNull();
  });
});

describe("playing a daily again", () => {
  const run = (score: number, extra: Partial<GameResult> = {}): GameResult => ({ gameId: "echo", mode: "daily", seed: `s${score}`, puzzle: 5, score, rounds: [], durationMs: 1000, finishedAt: "2026-12-19T10:00:00Z", ...extra });
  beforeEach(() => resultsStore.clear());
  const modes = () => resultsStore.getSnapshot().map((r) => [r.score, r.mode, r.puzzle]);

  it("a better run becomes the day's result, the old one stays as practice", () => {
    resultsStore.save(run(100));
    resultsStore.save(run(300, { replay: true }));
    expect(dailyResult(resultsStore.getSnapshot(), 5, "echo")?.score).toBe(300);
    expect(modes()).toEqual([[100, "practice", undefined], [300, "daily", 5]]);
  });
  it("a worse or equal run is practice", () => {
    resultsStore.save(run(300));
    resultsStore.save(run(100, { replay: true }));
    resultsStore.save(run(300, { replay: true }));
    expect(modes()).toEqual([[300, "daily", 5], [100, "practice", undefined], [300, "practice", undefined]]);
    expect(resultsStore.getSnapshot()[1]).not.toHaveProperty("replay");
  });
  it("other days and games are left alone", () => {
    resultsStore.save(run(300));
    resultsStore.save(run(100, { puzzle: 6 }));
    resultsStore.save(run(100, { gameId: "hue" }));
    expect(modes().every(([, mode]) => mode === "daily")).toBe(true);
  });
});
