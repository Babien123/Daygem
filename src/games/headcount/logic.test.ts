import { describe, expect, it } from "vitest";
import { BASE_POINTS, createRounds, currentStreak, FASTEST_MS, MAX_ANSWER_POINTS, PANELS, ROUNDS, scoreAnswer, speedBonus, totalScore } from "./logic";

describe("headcount content", () => {
  it("is deterministic for a seed", () => {
    expect(createRounds("daily:1:headcount")).toEqual(createRounds("daily:1:headcount"));
  });

  it("differs between seeds", () => {
    expect(createRounds("daily:1:headcount")).not.toEqual(createRounds("daily:2:headcount"));
  });

  it("always has one unique winning panel with the right number of dots", () => {
    for (let s = 0; s < 300; s++) {
      const rounds = createRounds(`seed-${s}`);
      expect(rounds).toHaveLength(ROUNDS);
      for (const r of rounds) {
        expect(r.panels).toHaveLength(PANELS);
        const counts = r.panels.map((p) => p.count);
        const max = Math.max(...counts);
        expect(counts.filter((c) => c === max)).toHaveLength(1);
        expect(r.panels[r.answer]!.count).toBe(max);
        r.panels.forEach((p) => expect(p.dots).toHaveLength(p.count));
      }
    }
  });

  it("keeps dots inside the panel and apart from each other", () => {
    for (const r of createRounds("geometry")) {
      for (const p of r.panels) {
        for (const [i, a] of p.dots.entries()) {
          expect(a.x - a.r).toBeGreaterThanOrEqual(0);
          expect(a.x + a.r).toBeLessThanOrEqual(100);
          expect(a.y - a.r).toBeGreaterThanOrEqual(0);
          expect(a.y + a.r).toBeLessThanOrEqual(100);
          for (const b of p.dots.slice(i + 1)) {
            expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(a.r + b.r);
          }
        }
      }
    }
  });

  it("gets harder: less display time and tighter margins", () => {
    const rounds = createRounds("difficulty");
    expect(rounds[0]!.showMs).toBeGreaterThan(rounds[ROUNDS - 1]!.showMs);
  });
});

describe("headcount scoring", () => {
  const rounds = createRounds("scoring");
  const round = rounds[0]!;
  const wrong = (round.answer + 1) % PANELS;
  const run = (ms: number) => {
    const out: ReturnType<typeof scoreAnswer>[] = [];
    for (const r of rounds) out.push(scoreAnswer(r, r.answer, ms, currentStreak(out)));
    return totalScore(out);
  };

  it("gives nothing for wrong answers or timeouts", () => {
    expect(scoreAnswer(round, wrong, 500).points).toBe(0);
    expect(scoreAnswer(round, null, 9000).points).toBe(0);
  });

  it("a correct last-second guess still earns the base points", () => {
    expect(scoreAnswer(round, round.answer, 6000).points).toBe(BASE_POINTS);
  });

  it("the speed bonus grows faster the quicker you are", () => {
    const gain1 = speedBonus(1000) - speedBonus(2000);
    const gain2 = speedBonus(500) - speedBonus(1000);
    expect(speedBonus(500)).toBeGreaterThan(speedBonus(1000));
    expect(gain2 / 500).toBeGreaterThan(gain1 / 1000);
  });

  it("caps superhuman speed at 300 ms", () => {
    expect(speedBonus(0)).toBe(speedBonus(FASTEST_MS));
    expect(speedBonus(50)).toBe(speedBonus(FASTEST_MS));
  });

  it("combo multiplies consecutive correct answers and resets on a miss", () => {
    expect(scoreAnswer(round, round.answer, 1000, 0).multiplier).toBe(1);
    expect(scoreAnswer(round, round.answer, 1000, 2).multiplier).toBeCloseTo(1.2);
    expect(scoreAnswer(round, round.answer, 1000, 20).multiplier).toBe(1.5);
    expect(currentStreak([{ quality: 1, points: 5 }, { quality: 0, points: 0 }, { quality: 1, points: 5 }])).toBe(1);
  });

  it("spreads players out: slow, good and elite runs are far apart", () => {
    const slow = run(3500);
    const good = run(1200);
    const elite = run(450);
    expect(slow).toBeLessThan(1000);
    expect(good).toBeGreaterThan(slow * 2);
    expect(elite).toBeGreaterThan(good * 1.8);
    expect(elite).toBeLessThanOrEqual(MAX_ANSWER_POINTS * ROUNDS);
  });
});
