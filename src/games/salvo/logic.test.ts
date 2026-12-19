import { describe, expect, it } from "vitest";
import { allSunk, createSetup, FLEET_CELLS, N, scoreGame, shipAt } from "./logic";

describe("salvo", () => {
  it("fleets have the right ships, no overlap, never touching", () => {
    for (let k = 0; k < 40; k++) {
      const { aiFleet, yourFleet } = createSetup(`s${k}`);
      for (const fleet of [aiFleet, yourFleet]) {
        const cells = fleet.flatMap((s) => s.cells);
        expect(new Set(cells).size).toBe(FLEET_CELLS);
        for (const s of fleet)
          for (const c of s.cells) {
            const x = c % N;
            const y = Math.floor(c / N);
            for (let dy = -1; dy <= 1; dy++)
              for (let dx = -1; dx <= 1; dx++) {
                const nx = x + dx;
                const ny = y + dy;
                if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
                const o = shipAt(fleet, ny * N + nx);
                if (o) expect(o).toBe(s);
              }
          }
      }
    }
  });

  it("the computer's plan sinks the fleet in a believable number of shots", () => {
    const lens: number[] = [];
    for (let k = 0; k < 60; k++) {
      const { aiPlan, yourFleet } = createSetup(`p${k}`);
      expect(new Set(aiPlan).size).toBe(aiPlan.length);
      expect(allSunk(yourFleet, new Set(aiPlan))).toBe(true);
      lens.push(aiPlan.length);
    }
    const avg = lens.reduce((a, b) => a + b, 0) / lens.length;
    // Between a random shooter (~60) and a perfect one (~30).
    expect(avg).toBeGreaterThan(38);
    expect(avg).toBeLessThan(50);
  });

  it("scores: fewer shots than the computer wins", () => {
    expect(scoreGame(30, 14, 40, true).result).toBe("win");
    expect(scoreGame(30, 14, 40, true).points).toBe(600 + 60 + 250);
    expect(scoreGame(41, 14, 40, true).result).toBe("loss");
    expect(scoreGame(20, 6, 40, false).points).toBe(150);
  });
});
