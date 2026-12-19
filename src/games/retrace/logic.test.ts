import { describe, expect, it } from "vitest";
import { countCrossings, createLevels, crosses, LENGTHS, scoreAttempt, TRIES } from "./logic";

describe("retrace", () => {
  it("makes valid neighbour paths with no repeats", () => {
    for (const seed of ["a", "b", "daily:12", "zz"]) {
      const levels = createLevels(seed);
      expect(levels).toHaveLength(LENGTHS.length);
      levels.forEach((tries, i) => {
        expect(tries).toHaveLength(TRIES);
        for (const l of tries) {
          expect(l.path).toHaveLength(LENGTHS[i]!);
          expect(new Set(l.path).size).toBe(l.path.length);
          for (let k = 1; k < l.path.length; k++) {
            const a = l.path[k - 1]!;
            const b = l.path[k]!;
            const dr = Math.abs(Math.floor(a / l.size) - Math.floor(b / l.size));
            const dc = Math.abs((a % l.size) - (b % l.size));
            expect(Math.max(dr, dc)).toBe(1);
          }
        }
      });
    }
  });
  it("adds crossings from level 5", () => {
    let crossed = 0;
    for (const seed of ["a", "b", "c", "d"]) for (const l of createLevels(seed)[6]!) if (countCrossings(l.size, l.path) > 0) crossed++;
    expect(crossed).toBeGreaterThan(8);
  });
  it("detects an X", () => {
    expect(crosses(4, 0, 5, 1, 4)).toBe(true);
    expect(crosses(4, 0, 5, 5, 0)).toBe(false);
    expect(crosses(4, 0, 5, 4, 1)).toBe(true);
    expect(crosses(4, 0, 1, 4, 5)).toBe(false);
  });
  it("scores longer and faster paths higher", () => {
    expect(scoreAttempt(4, 99_999, 0).points).toBe(100);
    expect(scoreAttempt(8, 99_999, 0).points).toBe(180);
    expect(scoreAttempt(8, 500, 0).points).toBeGreaterThan(180);
    expect(scoreAttempt(4, 99_999, 5).points).toBe(150);
  });
});
