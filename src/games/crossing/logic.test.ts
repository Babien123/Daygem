import { describe, expect, it } from "vitest";
import { CITIES } from "@/games/pinpoint/logic";
import { createRounds, labelOf, LINES, OPTIONS, ROUNDS, scoreAnswer } from "./logic";

describe("crossing", () => {
  it("six lines, six options, 2-4 right answers, never a flight's own endpoints", () => {
    for (const seed of ["a", "b", "c", "d", "2026-12-19", "daily:12"]) {
      const rs = createRounds(seed);
      expect(rs).toHaveLength(ROUNDS);
      expect(new Set(rs.map((r) => r.line.label)).size).toBe(ROUNDS);
      for (const r of rs) {
        expect(r.options).toHaveLength(OPTIONS);
        expect(new Set(r.options).size).toBe(OPTIONS);
        expect(r.answer.length).toBeGreaterThanOrEqual(2);
        expect(r.answer.length).toBeLessThanOrEqual(4);
        for (const a of r.answer) expect(r.line.yes).toContain(a);
        for (const o of r.options.filter((x) => !r.answer.includes(x))) expect(r.line.no).toContain(o);
        if (r.line.kind === "flight") {
          const ends = [r.line.from, r.line.to].map((n) => CITIES.find((c) => c.name === n)!.country);
          for (const o of r.options) expect(ends).not.toContain(labelOf(o));
        }
      }
    }
  });
  it("known facts hold", () => {
    const eq = LINES.find((l) => l.label === "The Equator")!;
    for (const n of ["Ecuador", "Colombia", "Brazil", "Gabon", "Kenya", "Indonesia", "DR Congo"]) expect(eq.yes).toContain(n);
    expect(eq.yes).not.toContain("Nigeria");
    const pm = LINES.find((l) => l.label === "The Prime Meridian")!;
    for (const n of ["United Kingdom", "France", "Spain", "Algeria", "Mali", "Ghana"]) expect(pm.yes).toContain(n);
    expect(pm.no).not.toContain("Burkina Faso");
    for (const l of LINES) for (const n of l.yes) expect(l.no).not.toContain(n);
  });
  it("scores", () => {
    const r = createRounds("a")[0]!;
    const wrong = r.options.filter((o) => !r.answer.includes(o));
    const perfect = scoreAnswer(r, r.answer, 1000, 0);
    expect(perfect.perfect).toBe(true);
    expect(perfect.points).toBe(r.answer.length * 60 + 150 + 150);
    expect(scoreAnswer(r, [r.answer[0]!, wrong[0]!], 1000, 3).points).toBe(0);
    expect(scoreAnswer(r, [r.answer[0]!], 1000, 3).points).toBe(60);
    expect(scoreAnswer(r, r.options, 1000, 0).perfect).toBe(false);
  });
});
