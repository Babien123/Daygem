import { describe, expect, it } from "vitest";
import { gemOdds, gemShareText } from "./gem-card-image";
import { gemById } from "./gem-list";

describe("gem share text", () => {
  it("names the stone, the day and the odds, with the link last", () => {
    const t = gemShareText({ gem: gemById("ruby"), puzzle: 12, flawless: true, count: 3, link: "https://daygem.com/" });
    expect(t.split("\n")).toEqual(["💎 Ruby collected · Daygem No. 12", "Epic, about 1 day in 13 · Flawless · ×3 in my collection", "Can you find one? https://daygem.com/"]);
  });
  it("leaves out flawless, the count of one and a missing link", () => {
    const t = gemShareText({ gem: gemById("quartz"), puzzle: 3, flawless: false, count: 1, link: null });
    expect(t).toBe("💎 Quartz collected · Daygem No. 3\nCommon, about 1 day in 4\nCan you find one?");
  });
  it("rarer stones have longer odds", () => {
    expect(gemOdds(gemById("diamond"))).toBeGreaterThan(gemOdds(gemById("ruby")));
  });
});
