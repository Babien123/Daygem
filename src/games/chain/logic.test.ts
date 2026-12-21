import { describe, expect, it } from "vitest";
import { commonStartersOf, createChain, easyPairs, hasWayOn, judge, sampleFor, scoreLink, startersOf, streakAt, toughBonus } from "./logic";

describe("chain", () => {
  it("has good starting points", () => {
    const easy = easyPairs();
    expect(easy.length).toBeGreaterThan(20);
    for (let s = 0; s < 100; s++) {
      const c = createChain(`s${s}`);
      expect(c.start).toMatch(/^[A-Z]{5}$/);
      expect(commonStartersOf(c.start.slice(3)).length).toBeGreaterThanOrEqual(25);
      expect(c.fresh.length).toBeGreaterThanOrEqual(20);
      for (const p of c.fresh) expect(commonStartersOf(p).length).toBeGreaterThanOrEqual(25);
    }
  });
  it("judges links", () => {
    const used = new Set(["STONE"]);
    expect(judge("NEAR", "NE", used)).toBe("ok");
    expect(judge("NEARS", "NE", used)).toBe("ok");
    expect(judge("NEA", "NE", used)).toBe("length");
    expect(judge("ARCH", "NE", used)).toBe("start");
    expect(judge("NEQZ", "NE", used)).toBe("word");
    expect(judge("STONE", "ST", used)).toBe("dupe");
    // Blocked words are never accepted.
    expect(startersOf("CU")).not.toContain("CUMS");
  });
  it("finds dead ends and hints", () => {
    expect(hasWayOn("NEWT", new Set())).toBe(false);
    expect(hasWayOn("NEAR", new Set())).toBe(true);
    const used = new Set<string>();
    let pair = "ST";
    for (let i = 0; i < 40; i++) {
      const w = sampleFor(pair, used);
      if (!w) break;
      expect(judge(w, pair, used)).toBe("ok");
      used.add(w);
      pair = w.slice(-2);
    }
    expect(used.size).toBeGreaterThan(5);
  });
  it("scores and combos", () => {
    expect(scoreLink("NEAR", "NE", 0, 0).points).toBe(40 + toughBonus("NE"));
    expect(scoreLink("STONE", "ST", 0, 5).points).toBe(105);
    const a = scoreLink("NEAR", "NE", 1000, 0);
    const b = scoreLink("ARCH", "AR", 5000, 1);
    expect(streakAt([a, b], 9000, 0)).toBe(2);
    expect(streakAt([a, b], 20_000, 0)).toBe(0);
    expect(streakAt([a, b], 9000, 4000)).toBe(1);
    expect(toughBonus("XY")).toBe(40);
  });
});
