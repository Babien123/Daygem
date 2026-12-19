import { describe, expect, it } from "vitest";
import { groupTable, movement } from "./league-group";
import { periodFor } from "./league-period";
import { gamesForPuzzle } from "./schedule";

describe("real league groups", () => {
  const today = 40;
  const period = periodFor(today, "week");
  const [g] = gamesForPuzzle(today);
  const members = [
    { key: "a", name: "Ann", you: true as const },
    { key: "b", name: "Bo" },
  ];
  const scores = [
    { key: "a", gameId: g!, puzzle: today, score: 5000 },
    { key: "b", gameId: g!, puzzle: today, score: 10 },
  ];

  it("always has 25 places: real players first, rivals in the rest", () => {
    const rows = groupTable("grp1", 0, members, scores, period, today, 1);
    expect(rows).toHaveLength(25);
    expect(rows.filter((r) => r.member.kind === "rival")).toHaveLength(23);
    expect(rows.find((r) => r.member.id === "b")!.member.kind).toBe("player");
  });

  it("is the same table for every member of the group", () => {
    const a = groupTable("grp1", 0, members, scores, period, today, 1).map((r) => [r.member.id, r.total]);
    const b = groupTable("grp1", 0, members.map((m) => ({ key: m.key, name: m.name })), scores, period, today, 1).map((r) => [r.member.id, r.total]);
    expect(b).toEqual(a);
    const other = groupTable("grp2", 0, members, scores, period, today, 1).map((r) => r.member.name);
    expect(other).not.toEqual(groupTable("grp1", 0, members, scores, period, today, 1).map((r) => r.member.name));
  });

  it("moves the top five up and the bottom five down, idle players stay", () => {
    expect(movement({ rank: 1, daysPlayed: 3 }, 0)).toBe("up");
    expect(movement({ rank: 6, daysPlayed: 3 }, 2)).toBe("stay");
    expect(movement({ rank: 21, daysPlayed: 1 }, 2)).toBe("down");
    expect(movement({ rank: 25, daysPlayed: 1 }, 0)).toBe("stay");
    expect(movement({ rank: 1, daysPlayed: 0 }, 2)).toBe("idle");
    expect(movement({ rank: 1, daysPlayed: 2 }, 6)).toBe("stay");
  });
});
