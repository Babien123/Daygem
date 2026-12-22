import { describe, expect, it } from "vitest";
import { LIVE_GAMES } from "@/games/registry";
import { DESCRIPTION_MAX, gameSearchText } from "@/platform/seo";
import { SEARCH_TEXT } from "./search-text";

const texts = LIVE_GAMES.map((g) => ({ id: g.id, ...gameSearchText(g) }));

describe("search titles and descriptions", () => {
  it("covers every live game, and nothing else", () => {
    expect(Object.keys(SEARCH_TEXT).sort()).toEqual(LIVE_GAMES.map((g) => g.id).sort());
  });

  it("gives every game its own title phrase and description", () => {
    expect(new Set(Object.values(SEARCH_TEXT).map((t) => t[0].toLowerCase())).size).toBe(LIVE_GAMES.length);
    expect(new Set(texts.map((t) => t.description)).size).toBe(LIVE_GAMES.length);
  });

  it("keeps them short enough to be shown whole", () => {
    // 65 characters with " · Daygem" on the end is about where Google cuts a title.
    expect(texts.filter((t) => `${t.title} · Daygem`.length > 65).map((t) => t.title)).toEqual([]);
    expect(texts.filter((t) => t.description.length > DESCRIPTION_MAX || t.description.length < 80).map((t) => t.id)).toEqual([]);
  });
});
