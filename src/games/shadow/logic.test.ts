import { describe, expect, it } from "vitest";
import { createPuzzles, inside, type Part, raster, ROUNDS } from "./logic";

const xor = (a: Uint8Array, b: Uint8Array) => a.reduce((t, v, i) => t + (v !== b[i] ? 1 : 0), 0);

describe("shadow", () => {
  it("is deterministic and seed dependent", () => {
    expect(createPuzzles("a")).toEqual(createPuzzles("a"));
    expect(createPuzzles("a")).not.toEqual(createPuzzles("b"));
  });

  it("knows what is inside each shape", () => {
    const base = { x: 50, y: 50, w: 20, h: 20, dir: 0, color: 0 };
    expect(inside({ ...base, kind: "rect" }, 59, 59)).toBe(true);
    expect(inside({ ...base, kind: "circle" }, 58, 58)).toBe(false);
    expect(inside({ ...base, kind: "pill", w: 40 }, 68, 50)).toBe(true);
    // A triangle pointing up is wide at the bottom, sharp at the top.
    const up: Part = { ...base, kind: "tri" };
    expect(inside(up, 58, 59)).toBe(true);
    expect(inside(up, 58, 41)).toBe(false);
    expect(inside({ ...up, dir: 2 }, 58, 41)).toBe(true);
    // Pointing right in a 30 × 10 box: apex at x 65, base at x 35.
    const right: Part = { ...base, kind: "tri", dir: 1, w: 30, h: 10 };
    expect(inside(right, 63, 50)).toBe(true);
    expect(inside(right, 36, 54)).toBe(true);
    expect(inside(right, 63, 54)).toBe(false);
    expect(inside({ ...right, dir: 3 }, 63, 54)).toBe(true);
    expect(inside({ ...right, dir: 3 }, 36, 54)).toBe(false);
  });

  it("has one true shadow and three that are clearly, fairly different", () => {
    for (let s = 0; s < 40; s++) {
      for (const p of createPuzzles(`s${s}`)) {
        expect(p.options).toHaveLength(4);
        expect(p.options[p.answer]!.parts).toEqual(p.gadget);
        const real = raster(p.gadget);
        const r = p.options.map((o) => raster(o.parts));
        p.options.forEach((o, i) => {
          if (i === p.answer) return;
          expect(o.change).not.toBeNull();
          expect(xor(r[i]!, real)).toBe(o.diff);
          expect(o.diff).toBeGreaterThanOrEqual(26);
          for (let k = 0; k < 4; k++) if (k !== i) expect(xor(r[i]!, r[k]!)).toBeGreaterThanOrEqual(24);
        });
        for (const part of p.gadget) {
          expect(part.x - part.w / 2).toBeGreaterThanOrEqual(4);
          expect(part.y + part.h / 2).toBeLessThanOrEqual(96);
        }
      }
    }
  }, 30_000);

  it("ramps: more parts and subtler changes", () => {
    const ps = createPuzzles("ramp");
    expect(ps).toHaveLength(ROUNDS);
    expect(ps[7]!.gadget.length).toBeGreaterThan(ps[0]!.gadget.length);
    let early = 0;
    let late = 0;
    for (let s = 0; s < 15; s++) {
      const q = createPuzzles(`r${s}`);
      early += q[0]!.options.reduce((t, o) => t + o.diff, 0);
      late += q[7]!.options.reduce((t, o) => t + o.diff, 0);
    }
    expect(late).toBeLessThan(early * 0.6);
  }, 30_000);
});
