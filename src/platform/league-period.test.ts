import { describe, expect, it } from "vitest";
import { puzzleNumberFor } from "./daily";
import { periodFor, previousPeriod } from "./league-period";
import { dateKeyForPuzzle } from "./theme";

describe("league periods", () => {
  const p = (key: string) => puzzleNumberFor(key);
  it("a month is the calendar month", () => {
    const dec = periodFor(p("2026-12-18"), "month");
    expect(dec.id).toBe("m2026-12");
    expect(dec.puzzles).toHaveLength(31);
    expect(dateKeyForPuzzle(dec.puzzles[0]!)).toBe("2026-12-01");
    expect(dateKeyForPuzzle(dec.puzzles[30]!)).toBe("2026-12-31");
    expect(dec.label).toBe("December 2026");
    const feb = periodFor(p("2027-02-10"), "month");
    expect(feb.puzzles).toHaveLength(28);
    expect(previousPeriod(feb).id).toBe("m2027-01");
  });
  it("a week runs Monday to Sunday", () => {
    const w = periodFor(p("2026-12-18"), "week");
    expect(dateKeyForPuzzle(w.puzzles[0]!)).toBe("2026-12-14");
    expect(w.puzzles).toHaveLength(7);
    expect(w.bestDays).toBe(5);
    expect(previousPeriod(w).puzzles[6]).toBe(w.puzzles[0]! - 1);
  });
});
