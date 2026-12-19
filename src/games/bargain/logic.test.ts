import { describe, expect, it } from "vitest";
import { createQuestions, money, ROUNDS, scoreAnswer } from "./logic";

const cents = (s: string) => Math.round(Number(s.replace("$", "")) * 100);

describe("bargain", () => {
  it("formats money", () => {
    expect(money(6000)).toBe("$60");
    expect(money(635)).toBe("$6.35");
    expect(money(5)).toBe("$0.05");
  });
  it("makes twelve questions with one right answer and distinct options", () => {
    for (const d of ["easy", "normal", "hard"] as const) {
      for (const seed of ["a", "b", "daily:1", "daily:2", "daily:3", "daily:4", "daily:5"]) {
        const qs = createQuestions(seed, d);
        expect(qs).toHaveLength(ROUNDS);
        for (let i = 1; i < qs.length; i++) expect(qs[i]!.kind).not.toBe(qs[i - 1]!.kind);
        for (const q of qs) {
          expect(new Set(q.options).size).toBe(q.options.length);
          expect(q.answer).toBeGreaterThanOrEqual(0);
          expect(q.answer).toBeLessThan(q.options.length);
          if (q.kind === "deal") {
            const [a, b] = q.deals!;
            const better = a!.price / a!.qty < b!.price / b!.qty ? 0 : 1;
            expect(better).toBe(q.answer);
            expect(a!.price / a!.qty).not.toBe(b!.price / b!.qty);
          } else {
            expect(q.options).toHaveLength(4);
            for (const o of q.options) expect(o.includes("−")).toBe(false);
          }
        }
      }
    }
  });
  it("gets the maths right", () => {
    for (const seed of ["m1", "m2", "m3", "m4", "m5", "m6", "m7", "m8"]) {
      for (const d of ["easy", "normal", "hard"] as const) {
        for (const q of createQuestions(seed, d)) {
          const right = cents(q.options[q.answer]!);
          const dollars = [...q.text.matchAll(/\$(\d+(?:\.\d+)?)/g)].map((m) => cents(`$${m[1]}`));
          const pcts = [...q.text.matchAll(/(\d+(?:\.\d+)?)%/g)].map((m) => Number(m[1]));
          if (q.kind === "discount") expect(right).toBe(dollars[0]! - Math.round((dollars[0]! * pcts[0]!) / 100));
          if (q.kind === "change") expect(right).toBe(dollars[1]! - dollars[0]!);
          if (q.kind === "tip" || q.kind === "tax") expect(right).toBe(dollars[0]! + Math.round((dollars[0]! * pcts[0]!) / 100));
          if (q.kind === "stacked") expect(right).toBe(Math.round(dollars[0]! * (1 - pcts[0]! / 100) * (1 - pcts[1]! / 100)));
          if (q.kind === "split") {
            const people = Number(q.text.match(/split (\d+) ways/)![1]);
            expect(right * people).toBe(Math.round(dollars[0]! * (1 + pcts[0]! / 100)));
          }
          if (q.kind === "total") {
            const n = Number(q.text.match(/^(\d+) /)![1]);
            expect(right).toBe(n * dollars[0]! + dollars[1]!);
          }
          if (q.kind === "percent") {
            const p = Number(q.options[q.answer]!.replace("%", ""));
            expect(Math.round(((dollars[0]! - dollars[1]!) / dollars[0]!) * 100)).toBe(p);
          }
        }
      }
    }
  });
  it("scores right answers with speed and combo", () => {
    const q = createQuestions("s")[0]!;
    expect(scoreAnswer(q, q.answer, 1000, 0, 12000).points).toBe(180);
    expect(scoreAnswer(q, q.answer, 1000, 5, 12000).points).toBe(270);
    expect(scoreAnswer(q, (q.answer + 1) % q.options.length, 1000, 5, 12000).points).toBe(0);
    expect(scoreAnswer(q, null, 1000, 5, 12000).points).toBe(0);
  });
});
