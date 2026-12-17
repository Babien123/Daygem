import { describe, expect, it } from "vitest";
import { allAchievements, SEASON_BADGE_AT } from "./achievements";
import { cleanName, makeFriendCode, parseFriendCode, type Player } from "./player";
import { gamesForPuzzle } from "./schedule";
import { daysLeft, seasonByNumber, seasonOfDate } from "./seasons";
import { setShareText, shareText } from "./share";
import type { GameResult } from "./types";

const player: Player = { id: "abc123", name: "Gustav", friends: [], leagues: [], seen: [] };
const res = (puzzle: number, gameId: string, score: number, extra: Partial<GameResult> = {}): GameResult => ({
  gameId, mode: "daily", seed: "x", puzzle, score, rounds: [{ quality: 1, points: score }], durationMs: 1000, finishedAt: "2026-12-16T10:00:00Z", ...extra,
});

describe("friend codes", () => {
  it("round-trip name and the last two weeks of daily scores", () => {
    const code = makeFriendCode(player, [res(2, "echo", 1234), res(2, "echo", 1, { mode: "practice" })], 2);
    expect(code.startsWith("FF1-")).toBe(true);
    const parsed = parseFriendCode(`Join me! ${code} thanks`);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.card).toMatchObject({ id: "abc123", name: "Gustav", days: { 2: { echo: 1234 } } });
    }
  });
  it("handles non-ASCII names", () => {
    const code = makeFriendCode({ ...player, name: "Åsa Öberg" }, [], 2);
    const p = parseFriendCode(code);
    expect(p.ok && p.card.name).toBe("Åsa Öberg");
  });
  it("rejects junk with a helpful message", () => {
    expect(parseFriendCode("hello").ok).toBe(false);
    expect(parseFriendCode("FF1-!!!notbase64").ok).toBe(false);
    expect(parseFriendCode("FF1-abcd").ok).toBe(false);
  });
  it("cleans names", () => {
    expect(cleanName("  <script>Bob</script>   ")).toBe("scriptBobscript");
    expect(cleanName("a".repeat(40))).toHaveLength(18);
  });
});

describe("seasons", () => {
  it("one per month from launch", () => {
    expect(seasonOfDate("2026-12-16")).toMatchObject({ number: 1, name: "First Light", start: "2026-12-01", end: "2026-12-31" });
    expect(seasonOfDate("2027-01-05").number).toBe(2);
    expect(seasonByNumber(3)).toMatchObject({ start: "2027-02-01", end: "2027-02-28" });
    expect(daysLeft(seasonOfDate("2026-12-16"), "2026-12-16")).toBe(16);
    expect(daysLeft(seasonOfDate("2026-12-31"), "2026-12-31")).toBe(1);
  });
});

describe("achievements", () => {
  it("unlock from results and are seasonal or permanent", () => {
    const set = gamesForPuzzle(2).map((g) => res(2, g, 500));
    const a = allAchievements({ results: set, today: 2, todayKey: "2026-12-16", player, league: null });
    const byId = new Map([...a.seasonal, ...a.permanent].map((x) => [x.id, x]));
    expect(byId.get("first")!.done).toBe(true);
    expect(byId.get("set")!.done).toBe(true);
    expect(byId.get("s1:regular")).toMatchObject({ done: false, progress: 1, goal: 15 });
    expect(byId.get("friend")!.done).toBe(false);
    expect(a.seasonal.length).toBeGreaterThanOrEqual(SEASON_BADGE_AT);
  });
  it("counts ghost wins and hard-mode scores", () => {
    const rs = [
      res(1, "echo", 900, { mode: "ghost", ghost: { name: "Mika", score: 800, puzzle: 1 } }),
      res(1, "blocks", 300, { mode: "practice", puzzle: undefined, difficulty: "hard" }),
    ];
    const a = allAchievements({ results: rs, today: 2, todayKey: "2026-12-16", player, league: null });
    expect(a.permanent.find((x) => x.id === "ghost1")!.done).toBe(true);
    expect(a.seasonal.find((x) => x.id === "s1:hard")!.progress).toBe(1);
  });
});

describe("share text", () => {
  it("is spoiler-free and includes the duel", () => {
    expect(shareText({ gameTitle: "Echo", puzzle: 2, score: 1200, rounds: [{ quality: 1, points: 1 }, { quality: 0, points: 0 }], ghost: { name: "Mika", score: 1000 } })).toBe(
      "Daygem No. 2 · Echo\n🟪⬛  1,200 pts\n👻 Beat Mika (1,000)\nCan you beat me?",
    );
  });
  it("puts the whole set in one message", () => {
    const t = setShareText({ puzzle: 2, streak: 4, lines: [{ title: "Echo", rounds: [{ quality: 1, points: 1 }], score: 10 }, { title: "Landmass", rounds: null, score: null }] });
    expect(t.split("\n")).toEqual(["Daygem No. 2 · 1/2", "Echo      🟪  10", "Landmass  not played", "Total 10 · 🔥 4-day streak", "Can you beat me?"]);
  });
  it("adds the comparison and a link when there is one", () => {
    const t = shareText({ gameTitle: "Echo", puzzle: 2, score: 1200, rounds: [{ quality: 1, points: 1 }], vs: "+18% on my usual", link: "https://example.com/daily" });
    expect(t.split("\n").slice(-2)).toEqual(["📈 +18% on my usual", "Can you beat me? https://example.com/daily"]);
  });
});

describe("long games share tidily", () => {
  it("squeezes many rounds into at most 15 squares, keeping the shape", async () => {
    const { compactRounds, sharePattern, SHARE_SQUARES } = await import("./share");
    const many = Array.from({ length: 120 }, (_, i) => ({ quality: i < 60 ? 1 : 0, points: 10 }));
    const c = compactRounds(many);
    expect(c).toHaveLength(SHARE_SQUARES);
    expect(c.reduce((t, r) => t + r.points, 0)).toBe(1200);
    expect(c[0]!.quality).toBe(1);
    expect(c[c.length - 1]!.quality).toBe(0);
    expect([...sharePattern(many)].length).toBe(SHARE_SQUARES);
    expect(compactRounds(many.slice(0, 5))).toHaveLength(5);
  });
});
