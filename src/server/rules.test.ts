import { describe, expect, it } from "vitest";
import { puzzleNumberFor } from "@/platform/daily";
import { claimError, isValidTzOffset, judge, livePuzzles, puzzleForOffset } from "./rules";

describe("server rules", () => {
  // 2026-12-17 23:30 UTC: still the 17th in London, already the 18th in Stockholm.
  const now = new Date("2026-12-17T23:30:00Z");
  const p17 = puzzleNumberFor("2026-12-17");

  it("finds today's puzzle from the player's time zone", () => {
    expect(puzzleForOffset(now, 0)).toBe(p17);
    expect(puzzleForOffset(now, 60)).toBe(p17 + 1);
    expect(puzzleForOffset(now, -300)).toBe(p17);
    expect(puzzleForOffset(new Date("2026-12-18T05:00:00Z"), -600)).toBe(p17);
  });

  it("knows which puzzles are live somewhere", () => {
    expect(livePuzzles(now)).toEqual([p17, p17 + 1]);
  });

  it("accepts only real time zones", () => {
    expect(isValidTzOffset(60)).toBe(true);
    expect(isValidTzOffset(-720)).toBe(true);
    expect(isValidTzOffset(841)).toBe(false);
    expect(isValidTzOffset(1.5)).toBe(false);
    expect(isValidTzOffset("60")).toBe(false);
  });

  it("rejects malformed claims", () => {
    expect(claimError({ score: 10, durationMs: 1000, rounds: [] })).toBeNull();
    expect(claimError({ score: -1, durationMs: 1000, rounds: [] })).toBe("bad-score");
    expect(claimError({ score: Number.NaN, durationMs: 1000, rounds: [] })).toBe("bad-score");
    expect(claimError({ score: 1, rounds: [] })).toBe("bad-duration");
    expect(claimError({ score: 1, durationMs: 1 })).toBe("bad-rounds");
  });

  it("flags implausible results instead of ranking them", () => {
    expect(judge({ score: 900, durationMs: 40_000, rounds: [] }, 45_000)).toEqual({ status: "counted" });
    expect(judge({ score: 900, durationMs: 40_000, rounds: [] }, 4_000)).toEqual({ status: "flagged", reason: "clock-mismatch" });
    expect(judge({ score: 900, durationMs: 200, rounds: [] }, 4_000)).toEqual({ status: "flagged", reason: "too-fast" });
    expect(judge({ score: 1e9, durationMs: 40_000, rounds: [] }, 45_000)).toEqual({ status: "flagged", reason: "score-too-high" });
  });
});

describe("auth base address", async () => {
  const { baseUrl } = await import("./auth");
  it("uses the production domain in production, not the deployment address", () => {
    expect(baseUrl({ VERCEL_ENV: "production", VERCEL_PROJECT_PRODUCTION_URL: "daygem.vercel.app", VERCEL_URL: "daygem-abc123.vercel.app" })).toBe("https://daygem.vercel.app");
    expect(baseUrl({ NEXT_PUBLIC_SITE_URL: "https://daygem.app", VERCEL_ENV: "production", VERCEL_PROJECT_PRODUCTION_URL: "daygem.vercel.app" })).toBe("https://daygem.app");
    expect(baseUrl({ VERCEL_ENV: "preview", VERCEL_BRANCH_URL: "daygem-git-x.vercel.app", VERCEL_URL: "daygem-abc.vercel.app" })).toBe("https://daygem-git-x.vercel.app");
  });
});

describe("outliers are held for review", async () => {
  const { outlierReason } = await import("./rules");
  const st = { n: 50, median: 1000, p99: 2000, fastMs: 20_000 };
  it("needs enough earlier results", () => {
    expect(outlierReason(9_999, 1_000, { ...st, n: 5 })).toBeNull();
    expect(outlierReason(9_999, 30_000, null)).toBeNull();
    expect(outlierReason(99_999, 30_000, null)).toBe("score-outlier");
  });
  it("holds scores far above everyone and runs far faster than everyone", () => {
    expect(outlierReason(2_500, 30_000, st)).toBeNull();
    expect(outlierReason(4_100, 30_000, st)).toBeNull();
    expect(outlierReason(8_100, 30_000, st)).toBe("score-outlier");
    expect(outlierReason(1_500, 9_000, st)).toBe("time-outlier");
    expect(outlierReason(200, 2_000, st)).toBeNull();
  });
});

describe("which database", async () => {
  const { databaseUrl } = await import("../../scripts/database-url.mjs");
  const env = { DATABASE_URL: "main", DATABASE_URL_UNPOOLED: "main-direct", PREVIEW_DATABASE_URL: "preview", PREVIEW_DATABASE_URL_UNPOOLED: "preview-direct" };
  it("production always uses the main database", () => {
    expect(databaseUrl({ ...env, VERCEL_ENV: "production" })).toBe("main");
    expect(databaseUrl({ ...env, VERCEL_ENV: "production" }, { unpooled: true })).toBe("main-direct");
  });
  it("previews use the preview database when there is one", () => {
    expect(databaseUrl({ ...env, VERCEL_ENV: "preview" })).toBe("preview");
    expect(databaseUrl({ ...env, VERCEL_ENV: "preview" }, { unpooled: true })).toBe("preview-direct");
    expect(databaseUrl({ DATABASE_URL: "main", VERCEL_ENV: "preview" })).toBe("main");
  });
  it("local runs and tests use DATABASE_URL", () => {
    expect(databaseUrl(env)).toBe("main");
    expect(databaseUrl({})).toBeUndefined();
  });
});
