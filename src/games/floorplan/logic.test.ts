import { describe, expect, it } from "vitest";
import { createHouses, findDoors, H, OBJECTS, PLAN, route, scorePick, TEMPLATES, W, walkMs } from "./logic";

describe("floorplan", () => {
  it("every template tiles the box and every room can be reached", () => {
    for (const n of [6, 7, 8] as const)
      for (const tpl of TEMPLATES[n]) {
        expect(tpl).toHaveLength(n);
        expect(tpl.reduce((a, [, , w, h]) => a + w * h, 0)).toBe(W * H);
        const rooms = tpl.map(([x, y, w, h]) => ({ x, y, w, h }));
        const doors = findDoors(rooms);
        for (let r = 1; r < n; r++) expect(() => route(doors, n, 0, r)).not.toThrow();
        // Rooms big enough to tap on a phone.
        for (const r of rooms) expect(Math.min(r.w, r.h)).toBeGreaterThanOrEqual(60);
      }
  });

  it("replays the walk into the final places and only walks through doors", () => {
    for (const seed of ["a", "b", "c", "daily:3", "zz", "q1", "q2"]) {
      const houses = createHouses(seed);
      expect(houses).toHaveLength(PLAN.length);
      houses.forEach((h, i) => {
        const spec = PLAN[i]!;
        expect(h.rooms).toHaveLength(spec.rooms);
        expect(h.asks).toHaveLength(spec.objects);
        const at = new Map<string, number>();
        let carrying: string | null = null;
        h.stops.forEach((s, k) => {
          if (k > 0) {
            const d = h.doors[s.door]!;
            const prev = h.stops[k - 1]!.room;
            expect([d.a, d.b].sort()).toEqual([prev, s.room].sort());
          }
          const ev = s.event;
          if (!ev) return;
          expect(ev.room).toBe(s.room);
          if (ev.kind === "drop") {
            expect([...at.values()]).not.toContain(s.room);
            at.set(ev.obj, s.room);
          } else if (ev.kind === "pick") {
            expect(carrying).toBeNull();
            expect(at.get(ev.obj)).toBe(s.room);
            at.delete(ev.obj);
            carrying = ev.obj;
          } else {
            expect(carrying).toBe(ev.obj);
            expect([...at.values()]).not.toContain(s.room);
            at.set(ev.obj, s.room);
            carrying = null;
          }
        });
        expect(carrying).toBeNull();
        expect(h.stops.filter((s) => s.event?.kind === "pick")).toHaveLength(spec.moves);
        for (const o of h.asks) {
          expect(OBJECTS).toContain(o);
          expect(h.final[o]).toBe(at.get(o));
        }
        expect(walkMs(h)).toBeLessThan(40_000);
      });
    }
  });

  it("scores the right room, flags the stale one", () => {
    for (let n = 0; n < 15; n++) {
      const h = createHouses(`s${n}`)[4]!;
      const moved = h.stops.find((s) => s.event?.kind === "pick")!.event!;
      const right = scorePick(h, moved.obj, h.final[moved.obj]!, 3);
      expect(right.right).toBe(true);
      expect(right.points).toBe(130);
      const stale = scorePick(h, moved.obj, moved.room, 3);
      expect(stale).toMatchObject({ right: false, stale: true, points: 0 });
    }
  });
});
