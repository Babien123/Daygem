import { comboMultiplier } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Floorplan: a light walks through a house from room to room, leaving one object in each room it
 * stops in. Later it comes back for some of them and carries them somewhere else. Then: where is
 * the key now? Tap the room. It is the old "memory palace" trick turned into a game: every object
 * is tied to a place, and the moves make you update the picture instead of just storing it.
 */

/** The plan is drawn in a W × H box. */
export const W = 300;
export const H = 200;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Room layouts: rectangles that tile the whole box. Every pair sharing a long enough wall gets a door. */
export const TEMPLATES: Record<6 | 7 | 8, readonly (readonly [number, number, number, number])[][]> = {
  6: [
    [
      [0, 0, 110, 95],
      [110, 0, 100, 95],
      [210, 0, 90, 120],
      [0, 95, 80, 105],
      [80, 95, 130, 105],
      [210, 120, 90, 80],
    ],
    [
      [0, 0, 140, 80],
      [140, 0, 160, 80],
      [0, 80, 90, 120],
      [90, 80, 110, 60],
      [90, 140, 110, 60],
      [200, 80, 100, 120],
    ],
    [
      [0, 0, 100, 120],
      [100, 0, 100, 100],
      [200, 0, 100, 100],
      [0, 120, 100, 80],
      [100, 100, 120, 100],
      [220, 100, 80, 100],
    ],
  ],
  7: [
    [
      [0, 0, 100, 90],
      [100, 0, 110, 70],
      [210, 0, 90, 90],
      [100, 70, 110, 60],
      [0, 90, 100, 110],
      [100, 130, 110, 70],
      [210, 90, 90, 110],
    ],
    [
      [0, 0, 80, 100],
      [80, 0, 70, 100],
      [150, 0, 70, 100],
      [220, 0, 80, 100],
      [0, 100, 100, 100],
      [100, 100, 90, 100],
      [190, 100, 110, 100],
    ],
  ],
  8: [
    [
      [0, 0, 100, 70],
      [0, 70, 100, 70],
      [0, 140, 100, 60],
      [100, 0, 100, 100],
      [100, 100, 100, 100],
      [200, 0, 100, 60],
      [200, 60, 100, 80],
      [200, 140, 100, 60],
    ],
    [
      [0, 0, 80, 90],
      [80, 0, 70, 90],
      [150, 0, 70, 90],
      [220, 0, 80, 90],
      [0, 90, 90, 110],
      [90, 90, 70, 110],
      [160, 90, 70, 110],
      [230, 90, 70, 110],
    ],
  ],
};

export const ROOM_NAMES = ["Kitchen", "Hall", "Study", "Bath", "Bedroom", "Lounge", "Pantry", "Office", "Library", "Garage", "Laundry", "Den", "Studio", "Dining", "Nursery", "Porch"] as const;

export const OBJECTS = ["key", "mug", "umbrella", "book", "glasses", "clock", "plant", "candle", "hat", "apple", "bell", "fish"] as const;
export type ObjectId = (typeof OBJECTS)[number];

export interface Room extends Rect {
  name: string;
  cx: number;
  cy: number;
}

export interface Door {
  a: number;
  b: number;
  x: number;
  y: number;
  /** "v": the door is in a vertical wall (rooms side by side). */
  dir: "v" | "h";
}

export type EventKind = "drop" | "pick" | "put";
export interface PlanEvent {
  kind: EventKind;
  obj: ObjectId;
  room: number;
}

/** One stop on the walk. `event` is set when something happens there. */
export interface Stop {
  room: number;
  /** Door passed to get here (-1 for the first stop). */
  door: number;
  event: PlanEvent | null;
}

export interface House {
  index: number;
  rooms: Room[];
  doors: Door[];
  stops: Stop[];
  /** Where each object ends up. */
  final: Partial<Record<ObjectId, number>>;
  /** Objects asked about, in order. */
  asks: ObjectId[];
  moveMs: number;
  dwellMs: number;
}

interface Spec {
  rooms: 6 | 7 | 8;
  objects: number;
  moves: number;
  moveMs: number;
  dwellMs: number;
}

export const PLAN: readonly Spec[] = [
  { rooms: 6, objects: 3, moves: 0, moveMs: 520, dwellMs: 1100 },
  { rooms: 6, objects: 4, moves: 0, moveMs: 480, dwellMs: 1000 },
  { rooms: 7, objects: 4, moves: 1, moveMs: 460, dwellMs: 1000 },
  { rooms: 7, objects: 5, moves: 1, moveMs: 440, dwellMs: 950 },
  { rooms: 8, objects: 6, moves: 2, moveMs: 420, dwellMs: 900 },
];

/** Doors between rooms that share at least `min` units of wall, in the middle of the shared part. */
export function findDoors(rooms: readonly Rect[], min = 36): Door[] {
  const doors: Door[] = [];
  for (let a = 0; a < rooms.length; a++)
    for (let b = a + 1; b < rooms.length; b++) {
      const p = rooms[a]!;
      const q = rooms[b]!;
      if (p.x + p.w === q.x || q.x + q.w === p.x) {
        const x = p.x + p.w === q.x ? q.x : p.x;
        const lo = Math.max(p.y, q.y);
        const hi = Math.min(p.y + p.h, q.y + q.h);
        if (hi - lo >= min) doors.push({ a, b, x, y: (lo + hi) / 2, dir: "v" });
      } else if (p.y + p.h === q.y || q.y + q.h === p.y) {
        const y = p.y + p.h === q.y ? q.y : p.y;
        const lo = Math.max(p.x, q.x);
        const hi = Math.min(p.x + p.w, q.x + q.w);
        if (hi - lo >= min) doors.push({ a, b, x: (lo + hi) / 2, y, dir: "h" });
      }
    }
  return doors;
}

/** Shortest walk from `from` to `to` as [room, door] steps (excluding the start). */
export function route(doors: readonly Door[], n: number, from: number, to: number): { room: number; door: number }[] {
  const prev: ({ room: number; door: number } | null)[] = Array(n).fill(null);
  const seen = new Set([from]);
  const queue = [from];
  while (queue.length) {
    const r = queue.shift()!;
    if (r === to) break;
    doors.forEach((d, di) => {
      const o = d.a === r ? d.b : d.b === r ? d.a : -1;
      if (o < 0 || seen.has(o)) return;
      seen.add(o);
      prev[o] = { room: r, door: di };
      queue.push(o);
    });
  }
  const out: { room: number; door: number }[] = [];
  for (let r = to; r !== from; ) {
    const p = prev[r];
    if (!p) throw new Error("rooms not connected");
    out.unshift({ room: r, door: p.door });
    r = p.room;
  }
  return out;
}

function buildRooms(rng: Rng, spec: Spec): Room[] {
  const tpl = rng.pick(TEMPLATES[spec.rooms]);
  const fx = rng.next() < 0.5;
  const fy = rng.next() < 0.5;
  const names = rng.shuffle(ROOM_NAMES);
  return tpl.map(([x0, y0, w, h], i) => {
    const x = fx ? W - x0 - w : x0;
    const y = fy ? H - y0 - h : y0;
    return { x, y, w, h, cx: x + w / 2, cy: y + h / 2, name: names[i]! };
  });
}

export function createHouses(seed: string): House[] {
  const rng = createRng(`floorplan:${seed}`);
  return PLAN.map((spec, index) => {
    const rooms = buildRooms(rng, spec);
    const doors = findDoors(rooms);
    const objs = rng.shuffle(OBJECTS).slice(0, spec.objects);
    const where = rng.shuffle([...rooms.keys()]);
    // Drops, one object per room.
    const events: PlanEvent[] = objs.map((obj, i) => ({ kind: "drop", obj, room: where[i]! }));
    const at = new Map<ObjectId, number>(objs.map((o, i) => [o, where[i]!]));
    // Moves come after the drops: fetch an object and carry it to an empty room.
    let lastMoved: ObjectId | null = null;
    for (let m = 0; m < spec.moves; m++) {
      const candidates = objs.filter((o) => o !== lastMoved && o !== objs[objs.length - 1]);
      const obj = rng.pick(candidates.length ? candidates : objs);
      const from = at.get(obj)!;
      const used = new Set(at.values());
      const empty = [...rooms.keys()].filter((r) => !used.has(r));
      const to = rng.pick(empty);
      events.push({ kind: "pick", obj, room: from }, { kind: "put", obj, room: to });
      at.set(obj, to);
      lastMoved = obj;
    }
    // The walk: start in a room next to the first drop, then the shortest way to each event.
    const firstNeighbours = doors.filter((d) => d.a === events[0]!.room || d.b === events[0]!.room).map((d) => (d.a === events[0]!.room ? d.b : d.a));
    const start = rng.pick(firstNeighbours);
    const stops: Stop[] = [{ room: start, door: -1, event: null }];
    let cur = start;
    for (const ev of events) {
      if (ev.room === cur) {
        // Two events in one room: step out and back in so each one has its own moment.
        const d = doors.findIndex((x) => x.a === cur || x.b === cur);
        const other = doors[d]!.a === cur ? doors[d]!.b : doors[d]!.a;
        stops.push({ room: other, door: d, event: null }, { room: cur, door: d, event: ev });
        continue;
      }
      const path = route(doors, rooms.length, cur, ev.room);
      path.forEach((p, i) => stops.push({ room: p.room, door: p.door, event: i === path.length - 1 ? ev : null }));
      cur = ev.room;
    }
    const final: Partial<Record<ObjectId, number>> = Object.fromEntries(at);
    const asks = rng.shuffle(objs);
    return { index, rooms, doors, stops, final, asks, moveMs: spec.moveMs, dwellMs: spec.dwellMs };
  });
}

/** Total walk time, for the HUD timer. */
export function walkMs(h: House): number {
  return h.stops.reduce((t, s, i) => t + (i === 0 ? 0 : h.moveMs * 2) + (s.event ? h.dwellMs : i === 0 ? 500 : 0), 0);
}

export interface Pick extends RoundOutcome {
  right: boolean;
  multiplier: number;
  tapped: number;
  /** The tap went to where the object was before it was moved. */
  stale: boolean;
}

export const BASE = 100;
/** Bonus for placing every object in a house. */
export const CLEAN_BONUS = 80;

export function scorePick(house: House, obj: ObjectId, tapped: number, streak: number): Pick {
  const right = house.final[obj] === tapped;
  const firstDrop = house.stops.find((s) => s.event?.kind === "drop" && s.event.obj === obj)?.room;
  const stale = !right && firstDrop === tapped;
  if (!right) return { right, multiplier: 1, points: 0, quality: 0, tapped, stale };
  const multiplier = comboMultiplier(streak);
  return { right, multiplier, points: Math.round(BASE * multiplier), quality: 1, tapped, stale };
}
