import polygonClipping, { type Polygon } from "polygon-clipping";
import type { Pt } from "./geometry";

/**
 * Recognisable silhouettes for Bisect, built from simple parts (rectangles,
 * ellipses, polygons) and merged into one outline. Parts must touch, and no
 * shape has holes, so the outline is the whole shape.
 * Coordinates are a rough 100 x 100 design box; the game rescales them.
 */

type Part = { rect: [number, number, number, number] } | { ellipse: [number, number, number, number] } | { poly: [number, number][] };

export interface ShapeDef {
  name: string;
  parts: Part[];
}

const ellipse = (cx: number, cy: number, rx: number, ry: number, n = 40): [number, number][] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
  });

export const SHAPES: ShapeDef[] = [
  {
    name: "Guitar",
    parts: [
      { ellipse: [50, 72, 19, 17] },
      { ellipse: [50, 47, 14, 13] },
      { rect: [47.5, 12, 5, 30] },
      { poly: [[45, 3], [55, 3], [54, 14], [46, 14]] },
    ],
  },
  {
    name: "Grand piano",
    parts: [
      { rect: [8, 46, 84, 13] },
      { poly: [[9, 46], [90, 46], [26, 16], [14, 18]] },
      { rect: [12, 58, 5, 26] },
      { rect: [83, 58, 5, 26] },
      { rect: [46, 58, 4, 22] },
      { rect: [42, 78, 12, 4] },
    ],
  },
  {
    name: "Car",
    parts: [
      { poly: [[4, 58], [8, 50], [26, 46], [96, 48], [96, 66], [4, 66]] },
      { poly: [[28, 47], [38, 32], [66, 32], [80, 48]] },
      { ellipse: [25, 67, 10, 10] },
      { ellipse: [76, 67, 10, 10] },
    ],
  },
  {
    name: "Airplane",
    parts: [
      { ellipse: [50, 50, 6, 44] },
      { poly: [[50, 38], [96, 58], [96, 64], [50, 55], [4, 64], [4, 58]] },
      { poly: [[50, 82], [67, 91], [67, 95], [50, 91], [33, 95], [33, 91]] },
    ],
  },
  {
    name: "Sailboat",
    parts: [
      { poly: [[6, 70], [94, 70], [80, 86], [18, 86]] },
      { rect: [48, 10, 3, 61] },
      { poly: [[50.5, 12], [50.5, 66], [86, 66]] },
      { poly: [[48.5, 20], [48.5, 66], [20, 66]] },
    ],
  },
  {
    name: "Fish",
    parts: [
      { ellipse: [44, 50, 34, 20] },
      { poly: [[72, 50], [96, 30], [92, 50], [96, 70]] },
      { poly: [[34, 32], [52, 22], [58, 34]] },
    ],
  },
  {
    name: "Rocket",
    parts: [
      { ellipse: [50, 46, 13, 40] },
      { poly: [[39, 58], [22, 88], [45, 82]] },
      { poly: [[61, 58], [78, 88], [55, 82]] },
      { rect: [44, 82, 12, 8] },
    ],
  },
  {
    name: "House",
    parts: [
      { rect: [18, 48, 64, 44] },
      { poly: [[10, 50], [50, 14], [90, 50]] },
      { rect: [64, 18, 9, 24] },
    ],
  },
  {
    name: "Tree",
    parts: [
      { rect: [45, 54, 10, 40] },
      { ellipse: [50, 34, 22, 22] },
      { ellipse: [33, 52, 16, 14] },
      { ellipse: [67, 52, 16, 14] },
    ],
  },
  {
    name: "Mushroom",
    parts: [
      { poly: [[8, 50], [14, 32], [30, 16], [50, 10], [70, 16], [86, 32], [92, 50]] },
      { poly: [[38, 50], [62, 50], [66, 90], [34, 90]] },
    ],
  },
  {
    name: "Whale",
    parts: [
      { ellipse: [42, 56, 36, 20] },
      { poly: [[72, 52], [84, 40], [98, 30], [92, 46], [98, 58], [84, 52]] },
      { poly: [[30, 70], [40, 74], [28, 84]] },
    ],
  },
  {
    name: "Teddy bear",
    parts: [
      { ellipse: [50, 30, 16, 15] },
      { ellipse: [37, 17, 6, 6] },
      { ellipse: [63, 17, 6, 6] },
      { ellipse: [50, 64, 20, 22] },
      { ellipse: [28, 56, 8, 13] },
      { ellipse: [72, 56, 8, 13] },
      { ellipse: [38, 86, 10, 8] },
      { ellipse: [62, 86, 10, 8] },
    ],
  },
];

function partPolygon(p: Part): Polygon {
  if ("rect" in p) {
    const [x, y, w, h] = p.rect;
    return [[[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]]];
  }
  const ring = "ellipse" in p ? ellipse(...p.ellipse) : p.poly;
  return [[...ring, ring[0]!]];
}

const cache = new Map<string, Pt[]>();

/** The merged outline of a shape, without the repeated closing point. */
export function outlineOf(def: ShapeDef): Pt[] {
  const hit = cache.get(def.name);
  if (hit) return hit;
  const [first, ...rest] = def.parts.map(partPolygon);
  const merged = polygonClipping.union(first!, ...rest);
  if (merged.length !== 1 || merged[0]!.length !== 1) throw new Error(`Shape ${def.name} must merge into one outline without holes`);
  const ring = merged[0]![0]!.slice(0, -1).map(([x, y]) => [x, y] as Pt);
  cache.set(def.name, ring);
  return ring;
}
