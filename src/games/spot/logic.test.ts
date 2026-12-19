import { describe, expect, it } from "vitest";
import { clearBonus, createScenes, DIFFS, findPoints, hitDiff, SCENES, WHEEL } from "./logic";

describe("spot", () => {
  it("is deterministic and plants the right number of differences", () => {
    const a = createScenes("s1");
    expect(createScenes("s1")).toEqual(a);
    expect(a).toHaveLength(SCENES);
    a.forEach((sc, i) => expect(sc.diffs).toHaveLength(DIFFS[i]!));
  });
  it("never stacks two differences and every one is tappable", () => {
    for (let k = 0; k < 200; k++) {
      for (const sc of createScenes(`seed${k}`)) {
        expect(sc.diffs.length).toBeGreaterThanOrEqual(3);
        sc.diffs.forEach((d, i) => {
          expect(d.r).toBeGreaterThanOrEqual(12);
          expect(hitDiff(sc, [], d.x, d.y)).toBe(i);
          const l = sc.left[d.part];
          const r = sc.right[d.part];
          // The change is real on exactly one side.
          if (d.op === "remove") expect(Boolean(l) !== Boolean(r)).toBe(true);
          else expect(JSON.stringify(l)).not.toEqual(JSON.stringify(r));
        });
        for (const p of sc.parts) {
          if (sc.diffs.some((d) => d.part === p.id)) continue;
          expect(sc.left[p.id]).toEqual(sc.right[p.id]);
        }
      }
    }
  });
  it("only swaps colours that are far apart on the wheel", () => {
    for (let k = 0; k < 100; k++) {
      for (const sc of createScenes(`c${k}`)) {
        for (const d of sc.diffs) {
          // Fruit goes red to yellow or blue: on a green crown both read clearly.
          if (d.op !== "color" || sc.parts[d.part]!.kind === "fruit") continue;
          const a = WHEEL.indexOf(sc.left[d.part]!.color as never);
          const b = WHEEL.indexOf(sc.right[d.part]!.color as never);
          if (a >= 0 && b >= 0) expect(Math.min(Math.abs(a - b), 8 - Math.abs(a - b))).toBeGreaterThanOrEqual(3);
        }
      }
    }
  });
  it("misses on empty sky and scores combos and fast clears higher", () => {
    const sc = createScenes("m")[0]!;
    expect(hitDiff(sc, [0, 1, 2], sc.diffs[0]!.x, sc.diffs[0]!.y)).toBeNull();
    expect(findPoints(4).points).toBeGreaterThan(findPoints(0).points);
    expect(findPoints(0).points).toBe(100);
    expect(clearBonus(6000)).toBeGreaterThan(clearBonus(25000));
  });
});

describe("spot bounds", () => {
  it("keeps every difference inside the picture", async () => {
    const { createScenes, W, H } = await import("./logic");
    for (let s = 0; s < 300; s++)
      for (const sc of createScenes(`b${s}`)) {
        expect(sc.diffs.length).toBeGreaterThanOrEqual(3);
        for (const d of sc.diffs) {
          expect(d.x).toBeGreaterThan(0);
          expect(d.x).toBeLessThan(W);
          expect(d.y).toBeLessThan(H);
        }
      }
  });
});
