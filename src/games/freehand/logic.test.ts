import { describe, expect, it } from "vitest";
import { evaluate, pointsFor, type Pt } from "./logic";

const circle = (r: number, wobble = 0, n = 200): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = (2 * Math.PI * i) / n;
    const rr = r * (1 + wobble * Math.sin(a * 7));
    return { x: 200 + rr * Math.cos(a), y: 200 + rr * Math.sin(a) };
  });

const polygon = (sides: number, R: number, rot: number): Pt[] => {
  const pts: Pt[] = [];
  for (let i = 0; i < sides; i++) {
    const a0 = rot + (2 * Math.PI * i) / sides;
    const a1 = rot + (2 * Math.PI * (i + 1)) / sides;
    for (let t = 0; t < 1; t += 0.02) {
      pts.push({ x: 200 + R * ((1 - t) * Math.cos(a0) + t * Math.cos(a1)), y: 200 + R * ((1 - t) * Math.sin(a0) + t * Math.sin(a1)) });
    }
  }
  pts.push(pts[0]!);
  return pts;
};

describe("freehand", () => {
  it("scores a perfect circle ~100 and a wobbly one lower", () => {
    expect(evaluate(circle(120), 0, 30).percent).toBeGreaterThan(99);
    const w = evaluate(circle(120, 0.05), 0, 30).percent;
    expect(w).toBeLessThan(88);
    expect(w).toBeGreaterThan(70);
  });
  it("fits rotated polygons", () => {
    expect(evaluate(polygon(4, 130, 0.3), 4, 30).percent).toBeGreaterThan(97);
    expect(evaluate(polygon(3, 130, 1.1), 3, 30).percent).toBeGreaterThan(97);
  });
  it("a circle is a poor square", () => {
    expect(evaluate(circle(120), 4, 30).percent).toBeLessThan(75);
  });
  it("rejects open strokes, tiny shapes and lines", () => {
    expect(evaluate(circle(120).slice(0, 120), 0, 30).invalid).toBe("not-closed");
    expect(evaluate(circle(10), 0, 30).invalid).toBe("too-small");
    const line = [...Array.from({ length: 50 }, (_, i) => ({ x: 100 + i * 4, y: 200 })), ...Array.from({ length: 50 }, (_, i) => ({ x: 300 - i * 4, y: 201 }))];
    expect(evaluate(line, 0, 30).invalid).not.toBeNull();
  });
  it("points curve", () => {
    expect(pointsFor(50)).toBe(0);
    expect(pointsFor(100)).toBe(1000);
    expect(pointsFor(90)).toBeGreaterThan(450);
  });
});
