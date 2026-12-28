import { describe, expect, it } from "vitest";
import { leagueShareText } from "./league-card-image";

describe("league share text", () => {
  it("names the league, your place and the link last", () => {
    expect(leagueShareText({ tier: 4, rank: 3, period: "week", link: "https://daygem.com/" }).split("\n")).toEqual(["💎 I just reached Sapphire league on Daygem", "Finished #3 in Emerald last week", "Can you catch me? https://daygem.com/"]);
  });
  it("leaves out a missing place and link", () => {
    expect(leagueShareText({ tier: 1, rank: null, period: "month", link: null })).toBe("💎 I just reached Topaz league on Daygem\nCan you catch me?");
  });
});
