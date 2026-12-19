import { describe, expect, it } from "vitest";
import { createPops, DURATION_MS, HOLES, scoreWhack } from "./logic";

describe("whack", () => {
  it("is deterministic and never stacks two pops in one hole", () => {
    expect(createPops("a")).toEqual(createPops("a"));
    for (let s = 0; s < 200; s++) {
      const pops = createPops(`s${s}`);
      expect(pops.length).toBeGreaterThan(55);
      const byHole = new Map<number, number>();
      for (const p of pops) {
        expect(p.hole).toBeGreaterThanOrEqual(0);
        expect(p.hole).toBeLessThan(HOLES);
        expect(p.atMs + p.lifeMs).toBeLessThan(DURATION_MS + 1500);
        expect(p.atMs).toBeGreaterThanOrEqual(byHole.get(p.hole) ?? 0);
        byHole.set(p.hole, p.atMs + p.lifeMs);
      }
      expect(pops.slice(0, 3).every((p) => p.kind === "gem")).toBe(true);
      const bombs = pops.filter((p) => p.kind === "bomb").length;
      expect(bombs).toBeGreaterThan(5);
      expect(bombs).toBeLessThan(pops.length / 2);
    }
  });

  it("gets faster", () => {
    const pops = createPops("speed");
    const early = pops.filter((p) => p.atMs < 10_000).length;
    const late = pops.filter((p) => p.atMs > DURATION_MS - 10_000).length;
    expect(late).toBeGreaterThan(early * 1.5);
    expect(pops.at(-1)!.lifeMs).toBeLessThan(pops[0]!.lifeMs);
  });

  it("scores speed and combo, and nothing for bombs or misses", () => {
    expect(scoreWhack("gem", "hit", 260, 0).points).toBe(100);
    expect(scoreWhack("gem", "hit", 2000, 0).points).toBe(40);
    expect(scoreWhack("gem", "hit", 260, 5).points).toBe(150);
    expect(scoreWhack("gold", "hit", 260, 0).points).toBe(210);
    expect(scoreWhack("bomb", "hit", 300, 3).points).toBe(0);
    expect(scoreWhack("gem", "miss", null, 3).points).toBe(0);
  });
});
