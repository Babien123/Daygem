import { describe, expect, it } from "vitest";
import { dateKeyIn, isTimeZone, nextReminder } from "./reminder-time";

const next = (now: string, tz: string, hour: number) => nextReminder(new Date(now), tz, hour).toISOString();

describe("daily reminder times", () => {
  it("picks today's hour when it is still to come, else tomorrow's", () => {
    expect(next("2026-12-22T05:00:00Z", "Europe/Stockholm", 8)).toBe("2026-12-22T07:00:00.000Z");
    expect(next("2026-12-22T07:00:00Z", "Europe/Stockholm", 8)).toBe("2026-12-23T07:00:00.000Z");
    expect(next("2026-12-31T23:30:00Z", "Europe/Stockholm", 8)).toBe("2027-01-01T07:00:00.000Z");
  });
  it("keeps the wall-clock hour when summer time starts and ends", () => {
    expect(next("2027-03-27T12:00:00Z", "Europe/Stockholm", 8)).toBe("2027-03-28T06:00:00.000Z");
    expect(next("2027-10-30T12:00:00Z", "Europe/Stockholm", 8)).toBe("2027-10-31T07:00:00.000Z");
  });
  it("works far east, far west and on half hours", () => {
    expect(next("2026-12-22T20:00:00Z", "Pacific/Kiritimati", 8)).toBe("2026-12-23T18:00:00.000Z");
    expect(next("2026-12-22T20:00:00Z", "Pacific/Honolulu", 12)).toBe("2026-12-22T22:00:00.000Z");
    expect(next("2026-12-22T00:00:00Z", "Asia/Kolkata", 8)).toBe("2026-12-22T02:30:00.000Z");
  });
  it("knows the local date and refuses made-up zones", () => {
    expect(dateKeyIn(new Date("2026-12-22T23:30:00Z"), "Europe/Stockholm")).toBe("2026-12-23");
    expect(isTimeZone("Europe/Stockholm")).toBe(true);
    expect(isTimeZone("Mars/Base")).toBe(false);
    expect(isTimeZone(3)).toBe(false);
  });
});
