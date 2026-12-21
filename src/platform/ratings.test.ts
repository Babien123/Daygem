import { describe, expect, it } from "vitest";
import { ASK_AGAIN_AFTER, isStars, ratingPrompt, cleanRatings, withRating, withReasonToggled } from "./ratings";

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

  it("keeps what was wrong only while the rating is low", () => {
    let s = withRating({}, "outline", 2, 1);
    s = withReasonToggled(s, "outline", "boring");
    s = withReasonToggled(s, "outline", "too-hard");
    expect(s.outline?.reasons).toEqual(["too-hard", "boring"]);
    s = withReasonToggled(s, "outline", "boring");
    expect(s.outline?.reasons).toEqual(["too-hard"]);
    expect(withRating(s, "outline", 1, 2).outline?.reasons).toEqual(["too-hard"]);
    const up = withRating(s, "outline", 4, 2);
    expect(up.outline?.reasons).toBeUndefined();
    expect(withReasonToggled(up, "outline", "bug")).toBe(up);
  });

  it("drops unknown reasons from storage", () => {
    expect(cleanRatings({ echo: { stars: 1, at: "x", plays: 2, reasons: ["bug", "hack<script>"] }, bad: { stars: 9 } })).toEqual({ echo: { stars: 1, at: "x", plays: 2, reasons: ["bug"] } });
  });
});
