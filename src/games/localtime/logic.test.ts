import { describe, expect, it } from "vitest";
import { clockKey, createRounds, hhmm, instantFor, offsetMinutes, PLACES, ROUNDS, scoreAnswer } from "./logic";

describe("local time", () => {
  it("knows real offsets, with summer time", () => {
    const winter = instantFor("2026-01-15");
    const summer = instantFor("2026-07-15");
    expect(offsetMinutes("Europe/Stockholm", winter)).toBe(60);
    expect(offsetMinutes("Europe/Stockholm", summer)).toBe(120);
    expect(offsetMinutes("Asia/Kolkata", winter)).toBe(330);
    expect(offsetMinutes("Asia/Kathmandu", winter)).toBe(345);
    expect(offsetMinutes("America/New_York", winter)).toBe(-300);
    expect(offsetMinutes("Australia/Sydney", winter)).toBe(660);
    expect(offsetMinutes("Pacific/Kiritimati", winter)).toBe(840);
    // Daily puzzle 1 is launch day (2026-12-15).
    expect(instantFor("daily:1:localtime")).toBe(Date.UTC(2026, 11, 15, 12));
    expect(instantFor("daily:200:localtime")).toBe(Date.UTC(2026, 11, 15 + 199, 12));
    for (const p of PLACES) expect(() => offsetMinutes(p.tz, winter)).not.toThrow();
  });
  it("rounds have one right answer among four, and it is right", () => {
    for (const seed of ["2026-12-17", "2026-06-21", "2027-03-29", "a"]) {
      const rs = createRounds(seed, new Date(Date.UTC(2026, 11, 17)));
      expect(rs).toHaveLength(ROUNDS);
      const when = instantFor(seed, new Date(Date.UTC(2026, 11, 17)));
      for (const r of rs) {
        expect(r.diff).toBe(offsetMinutes(r.to.tz, when) - offsetMinutes(r.from.tz, when));
        const total = r.at + r.diff;
        expect(r.answer.min).toBe(((total % 1440) + 1440) % 1440);
        expect(r.options).toHaveLength(4);
        expect(new Set(r.options.map(clockKey)).size).toBe(4);
        expect(r.options.map(clockKey)).toContain(clockKey(r.answer));
      }
    }
  });
  it("formats and scores", () => {
    expect(hhmm(0)).toBe("00:00");
    expect(hhmm(21 * 60 + 45)).toBe("21:45");
    const r = createRounds("2026-12-17")[0]!;
    expect(scoreAnswer(r, r.answer, 500, 0).points).toBe(250);
    const wrong = r.options.find((o) => clockKey(o) !== clockKey(r.answer))!;
    expect(scoreAnswer(r, wrong, 500, 0).points).toBe(0);
  });
});
