import { describe, expect, it } from "vitest";
import { type Action, BUILDINGS, canDo, createDay, finalScore, scoreRun, solve, startTown, step, TURNS } from "./logic";

function run(seed: string, choose: (day: ReturnType<typeof createDay>, town: ReturnType<typeof startTown>, t: number) => Action) {
  const day = createDay(seed);
  let town = startTown();
  for (let t = 0; t < TURNS; t++) {
    const a = choose(day, town, t);
    expect(canDo(town, a, day.offers[t]!)).toBe(true);
    town = step(town, a, day.events[t]!).town;
  }
  return { gold: finalScore(town), day };
}

describe("outpost", () => {
  it("deals the same day for everyone: three offers a turn, three events, a cheap start", () => {
    for (let s = 0; s < 50; s++) {
      const d = createDay(`d${s}`);
      expect(createDay(`d${s}`)).toEqual(d);
      expect(d.offers).toHaveLength(TURNS);
      for (const o of d.offers) expect(new Set(o).size).toBe(3);
      expect(d.offers[0]).toContain("farm");
      for (let t = 0; t < 3; t++) expect(d.offers[t]).not.toContain("monument");
      expect(d.events.filter(Boolean)).toHaveLength(3);
      expect(d.events[0]).toBeNull();
      expect(d.events[1]).toBeNull();
    }
  });
  it("pays out buildings, with events", () => {
    let town = { ...startTown(), gold: 20, farm: 2, mill: 1, mine: 1, bank: 1 };
    const plain = step(town, "trade", null);
    // farms 2, mill 2, mine 3, bank floor(22/4)=5 capped at 3, trade 2
    expect(plain.payout).toMatchObject({ farm: 2, mill: 2, mine: 3, bank: 3, trade: 2, total: 12 });
    expect(step(town, "trade", "drought").payout).toMatchObject({ farm: 0, mill: 0, mine: 3 });
    expect(step(town, "trade", "flood").payout.mine).toBe(0);
    expect(step(town, "trade", "boom").payout).toMatchObject({ farm: 4, mill: 4, mine: 6, bank: 6 });
    const taxed = step(town, "trade", "tax");
    expect(taxed.payout.tax).toBe(Math.floor((22 + 10) / 4));
    town = step(town, "farm", null).town;
    expect(town.farm).toBe(3);
  });
  it("finds a best plan that actually reaches its score, and beats simple habits", () => {
    let greedy = 0;
    for (let s = 0; s < 25; s++) {
      const day = createDay(`b${s}`);
      const { best, plan } = solve(day);
      expect(plan).toHaveLength(TURNS);
      const replay = run(`b${s}`, (_d, _t, t) => plan[t]!);
      expect(replay.gold).toBe(best);
      expect(run(`b${s}`, () => "trade").gold).toBeLessThan(best);
      // Always buy the dearest thing you can afford.
      const dear = run(`b${s}`, (d, town, t) => d.offers[t]!.filter((k) => canDo(town, k, d.offers[t]!)).sort((a, b) => BUILDINGS[b].cost - BUILDINGS[a].cost)[0] ?? "trade");
      expect(dear.gold).toBeLessThanOrEqual(best);
      greedy += dear.gold / best;
    }
    expect(greedy / 25).toBeLessThan(0.9);
  });
  it("scores against the best plan", () => {
    expect(scoreRun(100, 100)).toMatchObject({ points: 1200, perfect: true });
    expect(scoreRun(90, 100).points).toBe(810);
    expect(scoreRun(50, 100).points).toBe(250);
  });
});
