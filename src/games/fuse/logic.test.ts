import { describe, expect, it } from "vitest";
import { type Bomb, COOLDOWN_MS, createBombs, DURATION_MS, endOf, MIN_END_GAP_MS, scoreCut, SLOTS } from "./logic";

describe("fuse", () => {
  it("is deterministic and different per seed", () => {
    expect(createBombs("a")).toEqual(createBombs("a"));
    expect(createBombs("a")).not.toEqual(createBombs("b"));
  });

  it("never lights two bombs in one slot at once and fits in the clock", () => {
    for (let s = 0; s < 40; s++) {
      const bombs = createBombs(`s${s}`);
      expect(bombs.length).toBeGreaterThan(30);
      const bySlot = new Map<number, Bomb[]>();
      for (const b of bombs) {
        expect(b.slot).toBeGreaterThanOrEqual(0);
        expect(b.slot).toBeLessThan(SLOTS);
        expect(b.windowMs).toBeLessThan(b.burnMs);
        expect(b.windowMs).toBeGreaterThanOrEqual(280);
        expect(b.atMs).toBeLessThan(DURATION_MS);
        bySlot.set(b.slot, [...(bySlot.get(b.slot) ?? []), b]);
      }
      for (const list of bySlot.values()) for (let i = 1; i < list.length; i++) expect(list[i]!.atMs).toBeGreaterThanOrEqual(endOf(list[i - 1]!) + COOLDOWN_MS - 1);
    }
  });

  it("keeps fuse ends of overlapping bombs apart", () => {
    let close = 0;
    for (let s = 0; s < 40; s++) {
      const bombs = createBombs(`g${s}`);
      for (const a of bombs) for (const b of bombs) if (a.index < b.index && b.atMs < endOf(a) && Math.abs(endOf(a) - endOf(b)) < MIN_END_GAP_MS) close++;
    }
    // The nudge gives up after a few tries; that must be very rare.
    expect(close).toBeLessThan(5);
  });

  it("gets busier later on", () => {
    const bombs = createBombs("busy");
    const early = bombs.filter((b) => b.atMs < 12_000).length;
    const late = bombs.filter((b) => b.atMs > DURATION_MS - 2500 - 12_000).length;
    expect(late).toBeGreaterThan(early);
  });

  it("scores duds, cuts and blasts", () => {
    const b: Bomb = { index: 0, slot: 0, atMs: 0, burnMs: 3000, windowMs: 600, gold: false };
    expect(scoreCut(b, 1000, 0).outcome).toBe("dud");
    expect(scoreCut(b, 1000, 0).points).toBe(0);
    expect(scoreCut(b, null, 0).outcome).toBe("blown");
    expect(scoreCut(b, 3000, 0).outcome).toBe("blown");
    const first = scoreCut(b, 2400, 0);
    const last = scoreCut(b, 2990, 0);
    expect(first.outcome).toBe("cut");
    expect(first.points).toBe(30);
    expect(last.points).toBeGreaterThan(95);
    expect(scoreCut(b, 2990, 5).points).toBe(Math.round(last.base * 1.5));
    expect(scoreCut({ ...b, gold: true }, 2400, 0).points).toBe(90);
  });
});
