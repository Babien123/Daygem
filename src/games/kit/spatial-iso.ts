/**
 * Isometric projection shared by the spatial games, matching Blocks: +x (east) runs down-right,
 * +y (south) down-left, +z up. One unit of x is A pixels across and A/2 down.
 */
import type { Vec } from "./spatial-cube";

export type Pt = readonly [number, number];

export const iso = (x: number, y: number, z: number, A: number): Pt => [(x - y) * A, ((x + y) * A) / 2 - z * A];
export const isoV = (v: Vec | readonly [number, number, number], A: number): Pt => iso(v[0], v[1], v[2], A);
export const pts = (...ps: Pt[]) => ps.map(([a, b]) => `${a.toFixed(2)},${b.toFixed(2)}`).join(" ");

/**
 * SVG transform that maps a unit square centred on the origin (x and y in -0.5..0.5) onto a face:
 * its centre at `c`, local +x along world `u`, local +y along world `v` (both full edge lengths).
 * Draw anything flat inside a <g transform={faceMatrix(...)}> and it lands printed on that face.
 */
export function faceMatrix(c: readonly [number, number, number], u: readonly [number, number, number], v: readonly [number, number, number], A: number): string {
  const [e, f] = iso(c[0], c[1], c[2], A);
  const [a, b] = iso(u[0], u[1], u[2], A);
  const [cc, d] = iso(v[0], v[1], v[2], A);
  return `matrix(${a.toFixed(3)} ${b.toFixed(3)} ${cc.toFixed(3)} ${d.toFixed(3)} ${e.toFixed(2)} ${f.toFixed(2)})`;
}
