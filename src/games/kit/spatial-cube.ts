/**
 * Cube maths shared by the spatial games (Net, Roll): integer 3D vectors and the 24 rotations of a cube.
 *
 * World axes: +x east, +y south, +z up. On screen (isometric) +x runs down-right, +y down-left and +z up,
 * so the three faces a viewer sees are east (+x), south (+y) and top (+z).
 * Every rotation here is a proper rotation (no mirrors), so handedness never has to be reasoned about:
 * a "roll" is defined by where it sends vectors, and points on a face are carried along exactly.
 */

export type Vec = readonly [number, number, number];
/** A rotation as its three columns: where it sends +x, +y and +z. */
export type Rot = readonly [Vec, Vec, Vec];

export const EAST: Vec = [1, 0, 0];
export const WEST: Vec = [-1, 0, 0];
export const SOUTH: Vec = [0, 1, 0];
export const NORTH: Vec = [0, -1, 0];
export const UP: Vec = [0, 0, 1];
export const DOWN: Vec = [0, 0, -1];
export const AXES: readonly Vec[] = [EAST, WEST, SOUTH, NORTH, UP, DOWN];

export const IDENTITY: Rot = [EAST, SOUTH, UP];

export const neg = (v: Vec): Vec => [-v[0] || 0, -v[1] || 0, -v[2] || 0];
export const eq = (a: Vec, b: Vec) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
export const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const scale = (a: Vec, k: number): Vec => [a[0] * k, a[1] * k, a[2] * k];
export const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const vkey = (v: Vec) => v.join(",");

/** r applied to v. */
export const apply = (r: Rot, v: Vec): Vec => add(add(scale(r[0], v[0]), scale(r[1], v[1])), scale(r[2], v[2]));
/** a after b. */
export const compose = (a: Rot, b: Rot): Rot => [apply(a, b[0]), apply(a, b[1]), apply(a, b[2])];
/** The inverse (transpose) of a rotation. */
export const invert = (r: Rot): Rot => {
  const col = (i: 0 | 1 | 2): Vec => [r[0][i], r[1][i], r[2][i]];
  return [col(0), col(1), col(2)];
};
export const rotKey = (r: Rot) => r.map(vkey).join("|");
export const det = (r: Rot) => dot(r[0], cross(r[1], r[2]));

/** The world rotation of a cube rolling one square in a direction across the floor (it tips over its leading bottom edge). */
export function rollRot(dir: Vec): Rot {
  // The top goes toward dir, dir goes down, down goes back, back comes up. The sideways axis stays.
  const map = (v: Vec): Vec => (eq(v, UP) ? dir : eq(v, dir) ? DOWN : eq(v, DOWN) ? neg(dir) : eq(v, neg(dir)) ? UP : v);
  return [map(EAST), map(SOUTH), map(UP)];
}

/** All 24 rotations of a cube. */
export const ROTATIONS: readonly Rot[] = (() => {
  const out: Rot[] = [];
  for (const x of AXES)
    for (const y of AXES) {
      if (dot(x, y) !== 0) continue;
      out.push([x, y, cross(x, y)]);
    }
  return out;
})();

/** Rotate v a quarter turn clockwise as seen from above, in the floor plane (east -> south -> west -> north). */
export const turnCw = (v: Vec): Vec => [-v[1] || 0, v[0], v[2]];

/** The four grid directions in the floor plane, clockwise from east. */
export const FLOOR_DIRS: readonly Vec[] = [EAST, SOUTH, WEST, NORTH];
