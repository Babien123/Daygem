import { describe, expect, it } from "vitest";
import type { LeagueState, MemberKind, Row } from "./league";
import { moveNews, rivalOfWeek } from "./league-news";

const row = (id: string, rank: number, total: number, kind: MemberKind = "rival", daysPlayed = 2): Row => ({
  member: { id, name: id, kind, score: () => null },
  days: [],
  total,
  rank,
  daysPlayed,
});

function league(rows: Row[], history: LeagueState["history"] = []): LeagueState {
  return { tier: 1, week: 10, rows, you: rows.find((r) => r.member.kind === "you")!, history };
}

describe("move notice", () => {
  const rows = [row("you", 1, 100, "you")];
  it("says where you moved", () => {
    const up = moveNews(league(rows, [{ week: 9, tier: 0, rank: 3, moved: "up" }]), "w10");
    expect(up).toMatchObject({ moved: "up", from: "Quartz", to: "Topaz", rank: 3, key: "w10:up:1" });
    expect(moveNews(league(rows, [{ week: 9, tier: 2, rank: 22, moved: "down" }]), "w10")).toMatchObject({ moved: "down", to: "Topaz" });
  });
  it("stays quiet when nothing changed", () => {
    expect(moveNews(league(rows), "w10")).toBeNull();
    expect(moveNews(league(rows, [{ week: 9, tier: 1, rank: 9, moved: "stay" }]), "w10")).toBeNull();
    expect(moveNews(league(rows, [{ week: 9, tier: 1, rank: null, moved: "idle" }]), "w10")).toBeNull();
    expect(moveNews(league(rows, [{ week: 9, tier: 0, rank: 25, moved: "down" }]), "w10")).toBeNull();
  });
});

describe("rival of the week", () => {
  it("is the player just above you", () => {
    const r = rivalOfWeek(league([row("a", 1, 300), row("b", 2, 250), row("you", 3, 240, "you"), row("c", 4, 200)]));
    expect(r).toMatchObject({ ahead: true, gap: 10 });
    expect(r!.row.member.id).toBe("b");
  });
  it("is the one behind you when you lead", () => {
    const r = rivalOfWeek(league([row("you", 1, 300, "you"), row("b", 2, 280)]));
    expect(r).toMatchObject({ ahead: false, gap: 20 });
  });
  it("prefers a real player close by", () => {
    const r = rivalOfWeek(league([row("a", 1, 300), row("b", 2, 260), row("you", 3, 250, "you"), row("p", 5, 190, "player")]));
    expect(r!.row.member.id).toBe("p");
  });
  it("waits until you've played", () => {
    expect(rivalOfWeek(league([row("a", 1, 300), row("you", 2, 0, "you", 0)]))).toBeNull();
  });
});

describe("server league history", async () => {
  const { toLeagueState } = await import("./server-league");
  const { periodFor, previousPeriod } = await import("./league-period");
  const period = periodFor(30, "week");
  const base = { period, tier: 1, placed: false, group: null };
  it("keeps only the period right before this one as last week", () => {
    const prev = previousPeriod(period).id;
    const fresh = toLeagueState({ ...base, last: { id: prev, period: "x", tier: 0, rank: 2, moved: "up" } }, "Me", 30, 0.5);
    expect(moveNews(fresh, period.id)).toMatchObject({ to: "Topaz" });
    const old = toLeagueState({ ...base, last: { id: "w1", period: "x", tier: 0, rank: 2, moved: "up" } }, "Me", 30, 0.5);
    expect(old.history).toEqual([]);
  });
});
