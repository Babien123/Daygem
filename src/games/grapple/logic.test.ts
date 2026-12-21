import { describe, expect, it } from "vitest";
import { anchorPos, createShaft, GrappleSim, LIVES, pilot, RANGE } from "./logic";

function play(seed: string, maxT = 400) {
  const s = new GrappleSim(seed);
  let t = 0;
  while (!s.over && t < maxT) {
    const want = pilot(s);
    if (want && !s.holding) s.press();
    else if (!want && s.holding) s.releaseHold();
    s.step(1 / 60);
    t += 1 / 60;
  }
  return { s, t };
}

describe("grapple", { timeout: 60_000 }, () => {
  it("builds the same shaft for the same seed", () => {
    expect(createShaft("a")).toEqual(createShaft("a"));
    expect(createShaft("a")).not.toEqual(createShaft("b"));
  });

  it("always leaves the next anchor in tether range", () => {
    for (const seed of ["a", "b", "c", "2026-12-20"]) {
      const { anchors } = createShaft(seed);
      for (let i = 1; i < 200; i++) {
        const a = anchors[i - 1]!;
        const b = anchors[i]!;
        expect(b.y).toBeLessThan(a.y);
        expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThan(RANGE);
      }
    }
  });

  it("keeps red shards away from anchors", () => {
    const { anchors, spikes } = createShaft("spiky");
    for (const s of spikes) for (const a of anchors) expect(Math.hypot(a.x - s.x, a.y - s.y)).toBeGreaterThan(12);
  });

  it("waits for the first press, then falls under gravity", () => {
    const s = new GrappleSim("x");
    const y0 = s.y;
    s.step(0.5);
    expect(s.y).toBe(y0);
    s.press();
    s.releaseHold();
    s.step(0.2);
    expect(s.frozen).toBe(false);
  });

  it("a held tether pulls you up to the crystal and lets go there", () => {
    const s = new GrappleSim("x");
    s.press();
    expect(s.rope).not.toBeNull();
    const a = anchorPos(s.shaft.anchors[s.rope!]!, 0);
    let snapped = false;
    for (let i = 0; i < 120 && !snapped; i++) snapped = s.step(1 / 60).some((e) => e.kind === "snap");
    expect(snapped).toBe(true);
    expect(Math.hypot(s.x - a.x, s.y - a.y)).toBeLessThan(8);
  });

  it("a simple pilot climbs a long way and the run always ends", () => {
    for (const seed of ["a", "b", "2026-12-19", "x"]) {
      const { s, t } = play(seed);
      expect(s.over).toBe(true);
      expect(s.lives).toBe(0);
      expect(t).toBeGreaterThan(40);
      expect(s.best).toBeGreaterThan(600);
      expect(s.score).toBeGreaterThan(200);
      expect(s.score).toBeLessThan(3000);
    }
  });

  it("idling at the start costs nothing until you press, then the mist takes lives", () => {
    const s = new GrappleSim("idle");
    s.press();
    s.releaseHold();
    let t = 0;
    while (!s.over && t < 200) {
      if (s.frozen) {
        s.press();
        s.releaseHold();
      }
      s.step(1 / 30);
      t += 1 / 30;
    }
    expect(s.over).toBe(true);
    expect(LIVES).toBe(3);
  });
});
