import { describe, expect, it } from "vitest";
import { effectLine, foldRows, type RunEffect, betterThanPercent, bucketOf, friendMarks, friendsLine, gapAbove, needleAt, nextPlaceLine, ordinal, ordinalSuffix, placementText, topPercent } from "./rank";

describe("ordinal", () => {
  it("uses the right English ending", () => {
    const want: Record<number, string> = { 1: "1st", 2: "2nd", 3: "3rd", 4: "4th", 10: "10th", 11: "11th", 12: "12th", 13: "13th", 14: "14th", 21: "21st", 22: "22nd", 23: "23rd", 24: "24th", 100: "100th", 101: "101st", 102: "102nd", 103: "103rd", 111: "111th", 112: "112th", 113: "113th", 121: "121st", 1011: "1,011th", 1021: "1,021st", 2312: "2,312th" };
    for (const [k, v] of Object.entries(want)) expect(ordinal(Number(k))).toBe(v);
    expect(ordinalSuffix(22)).toBe("nd");
    expect(ordinalSuffix(1013)).toBe("th");
  });
});

describe("percentages", () => {
  it("top percent counts players at your place or better, never 0", () => {
    expect(topPercent(12, 248)).toBe(5);
    expect(topPercent(1, 248)).toBe(1);
    expect(topPercent(248, 248)).toBe(100);
    expect(topPercent(1, 5000)).toBe(1);
  });
  it("better-than counts the other players", () => {
    expect(betterThanPercent(1, 248)).toBe(100);
    expect(betterThanPercent(248, 248)).toBe(0);
    expect(betterThanPercent(171, 248)).toBe(31);
    expect(betterThanPercent(1, 1)).toBe(0);
  });
});

describe("placementText", () => {
  it("today's board: place among players, runs as an extra", () => {
    const t = placementText({ kind: "today", rank: 12, players: 248, runs: 3412 }, "Outline");
    expect(t.label).toBe("Your place today");
    expect(t.headline).toBe("12th place");
    expect(`${t.sub!.before}${t.sub!.strong}${t.sub!.after}`).toBe("out of 248 players who played Outline today");
    expect(t.pill).toBe("Top 5% · 3,412 runs played today");
    expect(t.crowd).toBe(true);
    expect(t.tier).toBe("top");
    expect(t.from).toBe(248);
  });
  it("no run count from the server: no made-up number", () => {
    expect(placementText({ kind: "today", rank: 12, players: 248 }, "Outline").pill).toBe("Top 5%");
    expect(placementText({ kind: "today", rank: 12, players: 248, runs: null }, "Outline").pill).toBe("Top 5%");
  });
  it("few players: no percentage, no curve", () => {
    const t = placementText({ kind: "today", rank: 2, players: 3, runs: 7 }, "Outline");
    expect(t.headline).toBe("2nd place");
    expect(`${t.sub!.before}${t.sub!.strong}${t.sub!.after}`).toBe("out of 3 players so far today");
    expect(t.pill).toBe("7 runs played today");
    expect(t.pill).not.toMatch(/%/);
    expect(t.crowd).toBe(false);
    expect(placementText({ kind: "today", rank: 2, players: 19 }, "Outline").pill).toBeNull();
    expect(placementText({ kind: "today", rank: 2, players: 20 }, "Outline").crowd).toBe(true);
  });
  it("alone on the board", () => {
    const t = placementText({ kind: "today", rank: 1, players: 1 }, "Outline");
    expect(t.headline).toBe("1st place");
    expect(`${t.sub!.before}${t.sub!.strong}${t.sub!.after}`).toBe("You're the first player today");
    expect(t.tier).toBe("rest");
  });
  it("a poor result is honest and kind", () => {
    const t = placementText({ kind: "today", rank: 171, players: 248 }, "Outline");
    expect(t.pill).toBe("Better than 31%");
    expect(t.tier).toBe("rest");
    const last = placementText({ kind: "today", rank: 248, players: 248 }, "Outline");
    expect(last.label).toBe("Tough one today");
    expect(last.pill).toBeNull();
  });
  it("podium and top 1% are gold", () => {
    expect(placementText({ kind: "today", rank: 3, players: 248 }, "Outline").tier).toBe("gold");
    expect(placementText({ kind: "today", rank: 40, players: 5000 }, "Outline").tier).toBe("gold");
    expect(placementText({ kind: "today", rank: 100, players: 248 }, "Outline").tier).toBe("upper");
  });
  it("league fallback", () => {
    const t = placementText({ kind: "league", rank: 4, players: 25 }, "Echo");
    expect(t.label).toBe("Your place in your league");
    expect(`${t.sub!.before}${t.sub!.strong}${t.sub!.after}`).toBe("out of 25 players in your league today");
    expect(t.crowd).toBe(false);
  });
  it("free play: this run among your own", () => {
    const t = placementText({ kind: "runs", rank: 3, runs: 12 }, "Outline");
    expect(t.headline).toBe("Your 3rd best");
    expect(`${t.sub!.before}${t.sub!.strong}${t.sub!.after}`).toBe("of 12 runs of Outline");
    expect(placementText({ kind: "runs", rank: 1, runs: 12 }, "Outline").headline).toBe("Your best run");
    expect(placementText({ kind: "runs", rank: 1, runs: 1 }, "Outline").headline).toBe("First run");
  });
  it("ghost duel: win, loss, tie", () => {
    expect(placementText({ kind: "ghost", name: "You", margin: 120 }, "Outline").spoken).toBe("You beat yesterday's you by 120.");
    expect(placementText({ kind: "ghost", name: "Mira", margin: -40 }, "Outline").spoken).toBe("Mira wins by 40.");
    expect(placementText({ kind: "ghost", name: "Mira", margin: 0 }, "Outline").headline).toBe("Dead heat");
  });
});

describe("boards beyond today", () => {
  const sub = (t: ReturnType<typeof placementText>) => `${t.sub!.before}${t.sub!.strong}${t.sub!.after}`;
  it("words follow the period", () => {
    const week = placementText({ kind: "today", range: "week", rank: 200, players: 248 }, "Outline");
    expect(week.label).toBe("Your place this week");
    expect(sub(week)).toBe("out of 248 players who played Outline this week");
    expect(sub(placementText({ kind: "today", range: "month", rank: 2, players: 3 }, "Outline"))).toBe("out of 3 players so far this month");
    const all = placementText({ kind: "today", range: "all", rank: 12, players: 248 }, "Outline");
    expect(all.label).toBe("Your place of all time");
    expect(sub(all)).toBe("out of 248 players who ever played Outline");
    expect(sub(placementText({ kind: "today", range: "all", rank: 1, players: 1 }, "Outline"))).toBe("You're the first player on this board");
  });
  it("says what the run did to your place", () => {
    const p = (rank: number, run: RunEffect | null) => effectLine({ kind: "today", rank, players: 50, run });
    const run = { status: "counted", score: 900, previousBest: 800, previousRank: 12 };
    expect(p(9, run)).toEqual({ text: "3 places up from your last best", up: 3 });
    expect(p(11, run)!.text).toBe("1 place up from your last best");
    expect(p(12, run)).toEqual({ text: "New best, 100 more than before", up: 0 });
    expect(p(12, { ...run, score: 500 })).toEqual({ text: "This run: 500. Your best, 800, still holds your place", up: 0 });
    expect(p(12, { ...run, previousBest: null, previousRank: null })).toBeNull();
    expect(p(12, { ...run, status: "review" })).toBeNull();
    expect(p(12, null)).toBeNull();
  });
});

describe("curve helpers", () => {
  const d = { lo: 0, hi: 1000, counts: Array.from({ length: 30 }, () => 1) };
  it("places the needle and the bucket", () => {
    expect(needleAt(d, 840)).toBeCloseTo(0.84);
    expect(needleAt(d, 2000)).toBe(1);
    expect(bucketOf(d, 840)).toBe(25);
    expect(bucketOf(d, 1000)).toBe(29);
    expect(needleAt({ lo: 5, hi: 5, counts: [3] }, 5)).toBe(0.5);
  });
  it("gap to the place above skips ties", () => {
    const near = [
      { rank: 10, name: "A", score: 860 },
      { rank: 11, name: "B", score: 845 },
      { rank: 12, name: "C", score: 840 },
      { rank: 12, name: "You", score: 840, you: true as const },
      { rank: 14, name: "D", score: 800 },
    ];
    expect(gapAbove(near, 840)).toEqual({ points: 5, rank: 11 });
    expect(gapAbove([{ rank: 1, name: "You", score: 900, you: true }], 900)).toBeNull();
    expect(gapAbove(undefined, 1)).toBeNull();
  });
  it("a folded board keeps the two nearest rows on each side of you", () => {
    const board = (n: number, me: number) => Array.from({ length: n }, (_, i) => ({ rank: i + 1, name: `P${i + 1}`, score: 1000 - i, ...(i + 1 === me ? { you: true as const } : {}) }));
    const ranks = (n: number, me: number) => foldRows(board(n, me)).map((r) => r.rank);
    expect(ranks(11, 6)).toEqual([4, 5, 6, 7, 8]);
    expect(ranks(6, 1)).toEqual([1, 2, 3]);
    expect(ranks(6, 6)).toEqual([4, 5, 6]);
    // A button in place of one row saves nothing.
    expect(ranks(6, 3)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(foldRows(board(9, 0))).toHaveLength(9);
  });
  it("Play again names the next place only when it is within reach", () => {
    const board = (above: number, mine: number) => ({ kind: "today" as const, rank: 3, players: 3, score: mine, near: [{ rank: 2, name: "A", score: above }, { rank: 3, name: "You", score: mine, you: true as const }] });
    expect(nextPlaceLine(board(1086, 1020), 1020)).toBe("66 points to 2nd place");
    expect(nextPlaceLine(board(1021, 1020), 1020)).toBe("1 point to 2nd place");
    // The place belongs to your best score, not to a worse run after it.
    expect(nextPlaceLine(board(1086, 1020), 300)).toBe("66 points to 2nd place");
    expect(nextPlaceLine(board(1951, 1020), 1020)).toBeNull();
    expect(nextPlaceLine(board(100, 0), 0)).toBeNull();
    expect(nextPlaceLine({ kind: "runs", rank: 2, runs: 5 }, 900)).toBeNull();
    expect(nextPlaceLine(null, 900)).toBeNull();
  });
});

describe("friends on the curve", () => {
  const friends: { id: string; name: string; days: Record<number, Record<string, number>> }[] = [
    { id: "a", name: "Mira", days: { 5: { outline: 700, echo: 100 } } },
    { id: "b", name: "Oskar", days: { 5: { outline: 400 }, 4: { outline: 999 } } },
    { id: "c", name: "Yara", days: { 4: { outline: 800 } } },
  ];
  it("keeps only friends who played this game on this puzzle, best first", () => {
    expect(friendMarks(friends, 5, "outline", 500)).toEqual([
      { id: "a", name: "Mira", score: 700, ahead: true },
      { id: "b", name: "Oskar", score: 400, ahead: false },
    ]);
    expect(friendMarks(friends, 5, "flinch", 500)).toEqual([]);
  });
  it("a tie is not ahead", () => {
    expect(friendMarks(friends, 5, "outline", 700)[0]!.ahead).toBe(false);
  });
  it("says where you stand in one line", () => {
    expect(friendsLine([])).toBeNull();
    expect(friendsLine(friendMarks(friends, 5, "outline", 500))).toBe("You're ahead of 1 of 2 friends");
    expect(friendsLine(friendMarks(friends, 5, "outline", 900))).toBe("You're ahead of all 2 friends");
    expect(friendsLine(friendMarks(friends, 5, "outline", 100))).toBe("All 2 friends are ahead of you");
    expect(friendsLine(friendMarks(friends, 5, "echo", 50))).toBe("Mira is ahead of you");
  });
});
