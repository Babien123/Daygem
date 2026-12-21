import { createRng, type Rng } from "@/platform/rng";

/**
 * Shadow: a little gadget built from coloured parts. Below it, four shadows. Only one is the shadow
 * of exactly that gadget; each of the others has one part moved, resized, reshaped or missing.
 * Every part shows in the outline, and every wrong shadow differs from the right one (and from the
 * other wrong ones) by a checked amount: plenty in early rounds, only a little later on.
 */

export const ROUNDS = 8;
export const VIEW = 100;
const GRID = 50; // raster samples per side for the outline checks
const CELL = VIEW / GRID;

export type Kind = "rect" | "circle" | "tri" | "pill";
export interface Part {
  kind: Kind;
  /** Centre and size (the drawn box, whatever way a triangle points) in view units. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Triangle direction: 0 up, 1 right, 2 down, 3 left. */
  dir: number;
  color: number;
}
export type Change = "move" | "size" | "swap" | "drop";

export interface Option {
  parts: Part[];
  /** What was changed (null for the real shadow) and which part. */
  change: Change | null;
  part: number;
  /** Raster cells that differ from the real outline. */
  diff: number;
}

export interface Puzzle {
  index: number;
  gadget: Part[];
  options: Option[];
  answer: number;
  timeMs: number;
}

const PARTS = [3, 3, 4, 4, 5, 5, 6, 6] as const;
/** Allowed outline difference (raster cells out of 2500) for each round's wrong shadows. */
const MIN_DIFF = [70, 60, 50, 42, 36, 32, 28, 26] as const;
const MAX_DIFF = [700, 520, 340, 260, 190, 150, 125, 105] as const;
const TIMES = [9000, 9000, 10_000, 10_000, 11_000, 11_000, 12_000, 12_000] as const;
export const COLORS = 5;

const r1 = (v: number) => Math.round(v * 10) / 10;

export function inside(p: Part, px: number, py: number): boolean {
  let dx = px - p.x;
  let dy = py - p.y;
  const hw = p.w / 2;
  const hh = p.h / 2;
  if (p.kind === "rect") return Math.abs(dx) <= hw && Math.abs(dy) <= hh;
  if (p.kind === "circle") return (dx / hw) ** 2 + (dy / hh) ** 2 <= 1;
  if (p.kind === "pill") {
    const rad = Math.min(hw, hh);
    const qx = Math.max(Math.abs(dx) - (hw - rad), 0);
    const qy = Math.max(Math.abs(dy) - (hh - rad), 0);
    return qx * qx + qy * qy <= rad * rad;
  }
  // Triangle: rotate the point so the apex points up, then test. w and h are the drawn box.
  let bw = p.w;
  let bh = p.h;
  if (p.dir === 1) [dx, dy, bw, bh] = [dy, -dx, p.h, p.w];
  else if (p.dir === 2) [dx, dy] = [-dx, -dy];
  else if (p.dir === 3) [dx, dy, bw, bh] = [-dy, dx, p.h, p.w];
  const t = (dy + bh / 2) / bh;
  return t >= 0 && t <= 1 && Math.abs(dx) <= (t * bw) / 2;
}

/** Raster cells one part covers. */
function partRaster(p: Part): Uint8Array {
  const out = new Uint8Array(GRID * GRID);
  // Only scan the part's bounding box (with a margin for sideways triangles).
  const ext = Math.max(p.w, p.h) / 2 + CELL;
  const gx0 = Math.max(0, Math.floor((p.x - ext) / CELL));
  const gx1 = Math.min(GRID - 1, Math.ceil((p.x + ext) / CELL));
  const gy0 = Math.max(0, Math.floor((p.y - ext) / CELL));
  const gy1 = Math.min(GRID - 1, Math.ceil((p.y + ext) / CELL));
  for (let gy = gy0; gy <= gy1; gy++)
    for (let gx = gx0; gx <= gx1; gx++) if (inside(p, (gx + 0.5) * CELL, (gy + 0.5) * CELL)) out[gy * GRID + gx] = 1;
  return out;
}

/** The outline as a bitmap: one byte per raster cell. */
export function raster(parts: readonly Part[]): Uint8Array {
  return union(parts.map(partRaster));
}
function union(rasters: readonly Uint8Array[]): Uint8Array {
  const out = new Uint8Array(GRID * GRID);
  for (const r of rasters) for (let i = 0; i < out.length; i++) out[i] = out[i]! | r[i]!;
  return out;
}
const xor = (a: Uint8Array, b: Uint8Array) => {
  let n = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++;
  return n;
};
/** For each part, the cells only it covers: how much of it shows in the outline. */
function ownCells(rasters: readonly Uint8Array[]): number[] {
  const count = new Uint8Array(GRID * GRID);
  for (const r of rasters) for (let i = 0; i < count.length; i++) count[i] = count[i]! + r[i]!;
  return rasters.map((r) => {
    let n = 0;
    for (let i = 0; i < count.length; i++) if (r[i] && count[i] === 1) n++;
    return n;
  });
}

const fits = (p: Part, m = 4) => {
  // w and h are always the drawn box, whatever way a triangle points.
  return p.x - p.w / 2 >= m && p.x + p.w / 2 <= VIEW - m && p.y - p.h / 2 >= m && p.y + p.h / 2 <= VIEW - m;
};

function makeGadget(rng: Rng, n: number): Part[] {
  for (;;) {
    const size = rng.range(34, 44);
    const body: Part = {
      kind: rng.pick<Kind>(["rect", "circle", "pill", "pill"]),
      x: 50,
      y: 50,
      w: r1(size * rng.range(0.9, 1.25)),
      h: r1(size * rng.range(0.85, 1.1)),
      dir: 0,
      color: rng.int(0, COLORS - 1),
    };
    const parts: Part[] = [body];
    const rasters: Uint8Array[] = [partRaster(body)];
    let guard = 0;
    while (parts.length < n && guard++ < 300) {
      const kind = rng.pick<Kind>(["rect", "circle", "tri", "pill"]);
      const a = rng.range(0, Math.PI * 2);
      const w = r1(rng.range(10, 24));
      const h = r1(kind === "circle" ? w * rng.range(0.85, 1.15) : rng.range(10, 24));
      const reach = Math.max(body.w, body.h) / 2 + rng.range(-2, 6);
      const p: Part = {
        kind,
        x: r1(50 + Math.cos(a) * reach * (body.w / Math.max(body.w, body.h))),
        y: r1(50 + Math.sin(a) * reach * (body.h / Math.max(body.w, body.h))),
        w,
        h,
        // Triangles point away from the body, mostly.
        dir: kind === "tri" ? (Math.round(((a + Math.PI / 2) / (Math.PI / 2)) + 4) % 4 + (rng.next() < 0.25 ? 2 : 0)) % 4 : 0,
        color: rng.int(0, COLORS - 1),
      };
      if (!fits(p)) continue;
      const pr = partRaster(p);
      // Every part has to show clearly in the outline, and must not hide an earlier one.
      if (ownCells([...rasters, pr]).every((c) => c >= 26)) {
        parts.push(p);
        rasters.push(pr);
      }
    }
    if (parts.length < n) continue;
    // Neighbouring parts in different colours, so the gadget reads as parts.
    for (let i = 1; i < parts.length; i++) if (parts[i]!.color === parts[0]!.color) parts[i]!.color = (parts[i]!.color + 1 + rng.int(0, COLORS - 2)) % COLORS;
    return parts;
  }
}

function change(rng: Rng, parts: readonly Part[], kind: Change, j: number): Part[] | null {
  const p = parts[j]!;
  if (kind === "drop") return j === 0 ? null : parts.filter((_, i) => i !== j);
  let q: Part;
  if (kind === "move") {
    const a = rng.range(0, Math.PI * 2);
    const d = rng.range(5, 10);
    q = { ...p, x: r1(p.x + Math.cos(a) * d), y: r1(p.y + Math.sin(a) * d) };
  } else if (kind === "size") {
    const f = rng.next() < 0.5 ? rng.range(0.62, 0.75) : rng.range(1.3, 1.45);
    q = { ...p, w: r1(p.w * f), h: r1(p.h * f) };
  } else {
    const kinds: Kind[] = (["rect", "circle", "tri", "pill"] as Kind[]).filter((k) => k !== p.kind);
    const kind2 = rng.pick(kinds);
    q = { ...p, kind: kind2, dir: kind2 === "tri" ? rng.int(0, 3) : 0 };
    if (p.kind === "tri" && rng.next() < 0.5) q = { ...p, dir: (p.dir + 2) % 4 };
  }
  if (!fits(q, 2)) return null;
  return parts.map((x, i) => (i === j ? q : x));
}

export function createPuzzles(seed: string): Puzzle[] {
  const rng = createRng(`shadow:${seed}`);
  return Array.from({ length: ROUNDS }, (_, index) => {
    for (;;) {
      const gadget = makeGadget(rng, PARTS[index]!);
      const partRs = gadget.map(partRaster);
      const real = union(partRs);
      const wrong: Option[] = [];
      const rasters: Uint8Array[] = [real];
      const kinds = rng.shuffle<Change>(["move", "size", "swap", "drop"]);
      let guard = 0;
      while (wrong.length < 3 && guard++ < 200) {
        // Different kinds of change first; repeat kinds only if needed.
        const kind = guard < 60 ? kinds[wrong.length % kinds.length]! : rng.pick(kinds);
        const j = rng.int(kind === "drop" ? 1 : 0, gadget.length - 1);
        if (guard < 120 && wrong.some((w) => w.part === j)) continue;
        const parts = change(rng, gadget, kind, j);
        if (!parts) continue;
        const ras = kind === "drop" ? union(partRs.filter((_, i) => i !== j)) : union(partRs.map((r, i) => (i === j ? partRaster(parts[j]!) : r)));
        const diff = xor(ras, real);
        if (diff < MIN_DIFF[index]! || diff > MAX_DIFF[index]!) continue;
        if (rasters.slice(1).some((r) => xor(r, ras) < Math.max(24, MIN_DIFF[index]! * 0.8))) continue;
        wrong.push({ parts, change: kind, part: j, diff });
        rasters.push(ras);
      }
      if (wrong.length < 3) continue;
      const answer = rng.int(0, 3);
      const options: Option[] = [...wrong];
      options.splice(answer, 0, { parts: gadget, change: null, part: -1, diff: 0 });
      return { index, gadget, options, answer, timeMs: TIMES[index]! };
    }
  });
}

export const CHANGE_TEXT: Record<Change, string> = { move: "one part moved", size: "one part resized", swap: "one part reshaped", drop: "one part missing" };
