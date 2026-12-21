import { describe, expect, it } from "vitest";
import { createRounds, diffPatterns, emptyPattern, encodePattern, ROUNDS, scoreRound, STEPS } from "./logic";

describe("groovebox", () => {
  it("builds six loops with every used row hitting at least once", () => {
    for (const d of ["easy", "normal", "hard"] as const) {
      for (let s = 0; s < 80; s++) {
        const rounds = createRounds(`g${s}`, d);
        expect(rounds).toHaveLength(ROUNDS);
        for (const r of rounds) {
          expect(r.target.kick[0]).toBe(0);
          for (const row of r.rows) {
            expect(r.target[row].length).toBeGreaterThan(0);
            for (const st of r.target[row]) expect(st).toBeGreaterThanOrEqual(0), expect(st).toBeLessThan(STEPS);
            expect(new Set(r.target[row]).size).toBe(r.target[row].length);
          }
          // kick and snare never land together, so each hit is clear
          for (const st of r.target.snare) expect(r.target.kick).not.toContain(st);
          for (const st of r.target.clap) expect(r.target.snare).not.toContain(st);
          // unused rows stay empty
          for (const row of ["snare", "hat", "clap"] as const) if (!r.rows.includes(row)) expect(r.target[row]).toEqual([]);
        }
      }
    }
  });

  it("starts with the kick alone and adds rows on normal", () => {
    const r = createRounds("plan");
    expect(r[0]!.rows).toEqual(["kick"]);
    expect(r[5]!.rows).toEqual(["kick", "snare", "hat"]);
    expect(createRounds("plan", "hard")[5]!.rows).toHaveLength(4);
  });

  it("diffs and scores", () => {
    const [r] = createRounds("diff");
    const rows = r!.rows;
    const same = diffPatterns(r!.target, r!.target, rows);
    expect(same).toMatchObject({ missed: 0, extra: 0, accuracy: 1 });
    expect(scoreRound(same, 1000).points).toBe(150);
    expect(scoreRound(same, 120_000).points).toBe(125);
    const none = diffPatterns(r!.target, emptyPattern(), rows);
    expect(none.accuracy).toBe(0);
    expect(scoreRound(none, 1000).points).toBe(0);
    const extra = { ...r!.target, kick: [...r!.target.kick, 7].filter((v, i, a) => a.indexOf(v) === i) };
    if (!r!.target.kick.includes(7)) {
      const d = diffPatterns(r!.target, extra, rows);
      expect(d.extra).toBe(1);
      expect(scoreRound(d, 1000).points).toBeLessThan(100);
    }
  });

  it("encodes and is deterministic", () => {
    expect(encodePattern({ kick: [0, 4], snare: [2, 6], hat: [], clap: [] }, ["kick", "snare"])).toBe("kick:0,4;snare:2,6");
    expect(createRounds("x", "hard")).toEqual(createRounds("x", "hard"));
  });
});
