import { describe, expect, it } from "vitest";
import { BANDS, BASE_POINTS, COUNTRIES, createRounds, formatGap, ROUNDS, scoreAnswer, SPEED } from "./logic";

describe("landmass data", () => {
  it("has a healthy pool of countries with sane areas", () => {
    expect(COUNTRIES.length).toBeGreaterThan(80);
    const by = (n: string) => COUNTRIES.find((c) => c.name === n)!.area;
    // Natural Earth borders, checked against published total areas (within 5%).
    expect(by("Sweden") / 450_295).toBeGreaterThan(0.95);
    expect(by("Sweden") / 450_295).toBeLessThan(1.05);
    expect(by("Germany") / 357_588).toBeGreaterThan(0.97);
    expect(by("Brazil") / 8_515_767).toBeGreaterThan(0.97);
    expect(by("Australia") / 7_692_024).toBeGreaterThan(0.97);
  });
});

describe("landmass rounds", () => {
  it("is deterministic and never repeats a country", () => {
    expect(createRounds("x")).toEqual(createRounds("x"));
    for (let s = 0; s < 300; s++) {
      const rounds = createRounds(`s${s}`);
      expect(rounds).toHaveLength(ROUNDS);
      const names = rounds.flatMap((r) => [r.a.name, r.b.name]);
      expect(new Set(names).size).toBe(names.length);
    }
  });

  it("marks the bigger country as the answer and keeps each round in its band", () => {
    for (let s = 0; s < 300; s++) {
      for (const r of createRounds(`b${s}`)) {
        const [big, small] = r.answer === 0 ? [r.a, r.b] : [r.b, r.a];
        expect(big.area).toBeGreaterThan(small.area);
        const [lo, hi] = BANDS[r.index]!;
        expect(r.ratio).toBeGreaterThanOrEqual(lo);
        expect(r.ratio).toBeLessThanOrEqual(hi);
      }
    }
  });

  it("puts the bigger country on either side about half the time", () => {
    let left = 0;
    let total = 0;
    for (let s = 0; s < 300; s++) for (const r of createRounds(`side${s}`)) (total++, r.answer === 0 && left++);
    expect(left / total).toBeGreaterThan(0.44);
    expect(left / total).toBeLessThan(0.56);
  });
});

describe("landmass scoring", () => {
  const round = createRounds("score")[0]!;
  const wrong = round.answer === 0 ? 1 : 0;

  it("gives nothing for a wrong pick or no pick", () => {
    expect(scoreAnswer(round, wrong, 500).points).toBe(0);
    expect(scoreAnswer(round, null, 8000).points).toBe(0);
  });

  it("pays base points plus a steep speed bonus", () => {
    const fast = scoreAnswer(round, round.answer, 600);
    const slow = scoreAnswer(round, round.answer, 7900);
    expect(fast.points).toBe(BASE_POINTS + SPEED.max);
    expect(slow.points).toBeGreaterThanOrEqual(BASE_POINTS);
    expect(slow.points).toBeLessThan(BASE_POINTS + 5);
    // Steep: halfway through the window is worth well under half the bonus.
    expect(scoreAnswer(round, round.answer, 4300).bonus).toBeLessThan(SPEED.max / 4);
  });

  it("applies the combo multiplier", () => {
    expect(scoreAnswer(round, round.answer, 600, 3).points).toBe(Math.round((BASE_POINTS + SPEED.max) * 1.3));
    expect(scoreAnswer(round, round.answer, 600, 9).multiplier).toBe(1.5);
  });

  it("describes gaps in plain words", () => {
    expect(formatGap(1.12)).toBe("12% bigger");
    expect(formatGap(2.34)).toBe("2.34× bigger");
  });
});
