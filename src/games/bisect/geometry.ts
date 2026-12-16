/** Small 2D helpers for Bisect. Points are [x, y] in board units (0..100). */

export type Pt = readonly [number, number];
export type Poly = readonly Pt[];

/** Signed area (shoelace). Positive for counter-clockwise in a y-up frame. */
export function signedArea(poly: Poly): number {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i]!;
    const [x2, y2] = poly[(i + 1) % poly.length]!;
    a += x1 * y2 - x2 * y1;
  }
  return a / 2;
}

export const area = (poly: Poly) => Math.abs(signedArea(poly));

/** Which side of the line p→q a point is on (positive = left). */
const side = (p: Pt, q: Pt, v: Pt) => (q[0] - p[0]) * (v[1] - p[1]) - (q[1] - p[1]) * (v[0] - p[0]);

/**
 * Keep the part of `poly` on one side of the infinite line through p and q
 * (Sutherland–Hodgman against one half-plane). Works for concave polygons too:
 * pieces that end up disconnected are joined by zero-width edges along the cut,
 * which add no area and draw on the cut line itself.
 */
export function clipHalf(poly: Poly, p: Pt, q: Pt, keepLeft: boolean): Pt[] {
  const out: Pt[] = [];
  const s = (v: Pt) => (keepLeft ? 1 : -1) * side(p, q, v);
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!;
    const b = poly[(i + 1) % poly.length]!;
    const sa = s(a);
    const sb = s(b);
    if (sa >= 0) out.push(a);
    if ((sa >= 0) !== (sb >= 0)) {
      const t = sa / (sa - sb);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}

export interface Split {
  left: Pt[];
  right: Pt[];
  /** Share of the total area on the left of p→q, 0..1. */
  leftShare: number;
}

export function split(poly: Poly, p: Pt, q: Pt): Split {
  const total = area(poly);
  const left = clipHalf(poly, p, q, true);
  const right = clipHalf(poly, p, q, false);
  return { left, right, leftShare: total > 0 ? area(left) / total : 0 };
}

export function centroid(poly: Poly): Pt {
  let cx = 0;
  let cy = 0;
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i]!;
    const [x2, y2] = poly[(i + 1) % poly.length]!;
    const f = x1 * y2 - x2 * y1;
    a += f;
    cx += (x1 + x2) * f;
    cy += (y1 + y2) * f;
  }
  if (Math.abs(a) < 1e-9) {
    const n = Math.max(1, poly.length);
    return [poly.reduce((t, v) => t + v[0], 0) / n, poly.reduce((t, v) => t + v[1], 0) / n];
  }
  return [cx / (3 * a), cy / (3 * a)];
}

/** The infinite line through p and q, clipped to the box [lo, hi]². Null if it misses. */
export function lineInBox(p: Pt, q: Pt, lo = 0, hi = 100): [Pt, Pt] | null {
  const dx = q[0] - p[0];
  const dy = q[1] - p[1];
  let t0 = -1e9;
  let t1 = 1e9;
  const edges: [number, number][] = [
    [-dx, p[0] - lo],
    [dx, hi - p[0]],
    [-dy, p[1] - lo],
    [dy, hi - p[1]],
  ];
  for (const [pp, qq] of edges) {
    if (Math.abs(pp) < 1e-12) {
      if (qq < 0) return null;
      continue;
    }
    const t = qq / pp;
    if (pp < 0) t0 = Math.max(t0, t);
    else t1 = Math.min(t1, t);
  }
  if (t0 > t1) return null;
  return [
    [p[0] + dx * t0, p[1] + dy * t0],
    [p[0] + dx * t1, p[1] + dy * t1],
  ];
}

/**
 * The line parallel to p→q that leaves `target` of the area on its left.
 * Found by bisection on the offset along the normal.
 */
export function idealCut(poly: Poly, p: Pt, q: Pt, target: number): [Pt, Pt] {
  const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
  const nx = -(q[1] - p[1]) / len; // left normal
  const ny = (q[0] - p[0]) / len;
  const at = (o: number): [Pt, Pt] => [
    [p[0] + nx * o, p[1] + ny * o],
    [q[0] + nx * o, q[1] + ny * o],
  ];
  // Moving the line toward the left normal shrinks the left share.
  let lo = -200;
  let hi = 200;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    const [a, b] = at(mid);
    if (split(poly, a, b).leftShare > target) lo = mid;
    else hi = mid;
  }
  return at((lo + hi) / 2);
}
