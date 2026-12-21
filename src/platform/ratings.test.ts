import { describe, expect, it } from "vitest";
import { ASK_AGAIN_AFTER, isStars, ratingPrompt, withRating } from "./ratings";

describe("ratings", () => {
  it("accepts only whole stars from 1 to 5", () => {
    expect([1, 2, 3, 4, 5].every(isStars)).toBe(true);
    expect([0, 6, 2.5, "3", null].some(isStars)).toBe(false);
  });

  it("keeps one rating per game, the latest wins", () => {
    let s = withRating({}, "outline", 3, 1, new Date("2026-12-21T10:00:00Z"));
    s = withRating(s, "echo", 5, 2);
    s = withRating(s, "outline", 4, 6, new Date("2026-12-21T11:00:00Z"));
    expect(s.outline).toEqual({ stars: 4, at: "2026-12-21T11:00:00.000Z", plays: 6 });
    expect(s.echo?.stars).toBe(5);
  });

  it("asks the first time, then again only after many more plays", () => {
    expect(ratingPrompt(undefined, 1)).toBe("ask");
    const r = { stars: 4 as const, at: "", plays: 3 };
    expect(ratingPrompt(r, 4)).toBe("rated");
    expect(ratingPrompt(r, 3 + ASK_AGAIN_AFTER)).toBe("ask-again");
  });
});
