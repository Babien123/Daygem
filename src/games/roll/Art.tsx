import type { ReactNode } from "react";
import { AXES, cross, type Rot, UP, type Vec } from "@/games/kit/spatial-cube";
import { faceMatrix, iso } from "@/games/kit/spatial-iso";
import { PIPS } from "./logic";

export type V3 = [number, number, number];
const vadd = (a: readonly number[], b: readonly number[]): V3 => [a[0]! + b[0]!, a[1]! + b[1]!, a[2]! + b[2]!];
const vscale = (a: readonly number[], k: number): V3 => [a[0]! * k, a[1]! * k, a[2]! * k];
const vdot = (a: readonly number[], b: readonly number[]) => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
const vcross = (a: readonly number[], b: readonly number[]): V3 => [a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!];
const applyR = (r: Rot, v: readonly number[]): V3 => vadd(vadd(vscale(r[0], v[0]!), vscale(r[1], v[1]!)), vscale(r[2], v[2]!));

/** Rotate v by angle th round the unit axis k (Rodrigues). */
function turn(v: V3, k: readonly number[], th: number): V3 {
  const c = Math.cos(th);
  const s = Math.sin(th);
  return vadd(vadd(vscale(v, c), vscale(vcross(k, v), s)), vscale(k, vdot(k, v) * (1 - c)));
}

const PIP_AT: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};

/** Pips for a number in a unit square centred on the origin: hollows with a lit lower rim. The 1 is always pink. */
export function Pips({ n, fill = "#4d1f80", rim = "#ffffff", r = 0.1 }: { n: number; fill?: string; rim?: string; r?: number }) {
  return (
    <>
      {PIP_AT[n]!.map(([x, y], i) => {
        const size = n === 1 ? r * 1.5 : r;
        return (
          <g key={i}>
            <circle cx={x * 0.26 + 0.012} cy={y * 0.26 + 0.026} r={size} fill={rim} />
            <circle cx={x * 0.26} cy={y * 0.26} r={size} fill={n === 1 ? "#ee2c82" : fill} />
          </g>
        );
      })}
    </>
  );
}

/** Each body face with a fixed in-face frame, so pips turn with the die. */
const FACES = AXES.map((nb) => {
  const u: Vec = Math.abs(nb[2]) === 1 ? [1, 0, 0] : cross(nb, [0, 0, -1]);
  const vb = cross(nb, u);
  return { nb, ub: u, vb, n: PIPS[nb.join(",")]! };
});

/** White where the lamp hits a side, lilac where it doesn't. */
const lit = (k: number) => {
  const mix = (from: number, to: number) => Math.round(from + (to - from) * Math.max(0, Math.min(1, k)));
  return `rgb(${mix(168, 255)}, ${mix(148, 255)}, ${mix(232, 255)})`;
};

/**
 * The die at square (x, y) with rotation r, part way (t 0..1) through a roll toward dir.
 * Drawn as its visible faces in isometric view. At rest the number on top is pink: that is the one that counts.
 */
export function DieSvg({ x, y, r, dir, t, A, lift = 0 }: { x: number; y: number; r: Rot; dir: Vec | null; t: number; A: number; lift?: number }) {
  const centre: V3 = [x + 0.5, y + 0.5, 0.5 + lift];
  const th = dir ? (t * Math.PI) / 2 : 0;
  const k: V3 = dir ? (vcross(UP, dir) as V3) : [0, 0, 1];
  const pivot: V3 = dir ? vadd(vscale(dir, 0.5), [0, 0, -0.5]) : [0, 0, 0];
  const place = (p: V3): V3 => vadd(vadd(centre, pivot), turn(vadd(p, vscale(pivot, -1)), k, th));
  const vec = (v: V3): V3 => turn(v, k, th);
  const sides = FACES.flatMap((f) => {
    const n = vec(applyR(r, f.nb));
    if (n[0] + n[1] + n[2] <= 1e-4) return [];
    const at = faceMatrix(place(applyR(r, vscale(f.nb, 0.5))), vec(applyR(r, f.ub)), vec(applyR(r, f.vb)), A);
    return [{ f, at, light: 0.18 + 0.82 * n[2] + 0.5 * n[1], top: n[2] > 0.99 }];
  });
  return (
    <g>
      {/* Edges first: they show round the soft corners of the sides. */}
      {sides.map(({ f, at }) => (
        <rect key={f.n} transform={at} x="-0.5" y="-0.5" width="1" height="1" rx="0.06" fill="#9b83dd" stroke="#6d4fb8" strokeWidth="1.6" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      ))}
      {sides.map(({ f, at, light, top }) => (
        <g key={f.n} transform={at}>
          <rect x="-0.475" y="-0.475" width="0.95" height="0.95" rx="0.17" fill={lit(light)} />
          <Pips n={f.n} fill={top ? "#ee2c82" : undefined} rim={lit(light + 0.3)} />
        </g>
      ))}
    </g>
  );
}

const WOOD = { top: ["#ffcf7d", "#f5a93f"], left: ["#f7a13c", "#dd7f1f"], right: ["#d9771f", "#b85d12"] } as const;

/** A crate standing on square (x, y): what the die can't roll through. */
export function Crate({ x, y, A }: { x: number; y: number; A: number }) {
  const h = 0.74;
  const sides = [
    { key: "right", at: faceMatrix([x + 0.96, y + 0.5, h / 2], [0, -0.92, 0], [0, 0, -h], A) },
    { key: "left", at: faceMatrix([x + 0.5, y + 0.96, h / 2], [0.92, 0, 0], [0, 0, -h], A) },
    { key: "top", at: faceMatrix([x + 0.5, y + 0.5, h], [0.92, 0, 0], [0, 0.92, 0], A) },
  ] as const;
  return (
    <g strokeLinejoin="round">
      {sides.map(({ key, at }) => (
        <g key={key} transform={at}>
          <rect x="-0.5" y="-0.5" width="1" height="1" rx="0.05" fill={WOOD[key][0]} stroke="#8a420c" strokeWidth="1.3" vectorEffect="non-scaling-stroke" />
          <rect x="-0.35" y="-0.33" width="0.7" height="0.66" rx="0.04" fill={WOOD[key][1]} />
          {key === "top" ? (
            <path d="M-0.35 -0.11H0.35M-0.35 0.11H0.35" stroke={WOOD.right[0]} strokeWidth="0.04" />
          ) : (
            <path d="M-0.33 -0.31L0.33 0.31" stroke={WOOD[key][0]} strokeWidth="0.17" />
          )}
        </g>
      ))}
    </g>
  );
}

/** The gem's square: a pink plate with the number that has to be on top. */
export function GemPad({ x, y, want, A }: { x: number; y: number; want: number; A: number }) {
  return (
    <g transform={faceMatrix([x + 0.5, y + 0.5, 0], [0.92, 0, 0], [0, 0.92, 0], A)}>
      <rect x="-0.5" y="-0.5" width="1" height="1" rx="0.16" fill="#ffb0d5" />
      <rect x="-0.43" y="-0.43" width="0.86" height="0.86" rx="0.12" fill="#e6388f" />
      <Pips n={want} fill="#ffffff" rim="#a5165f" r={0.095} />
      {want === 1 && <circle r="0.145" fill="#ffffff" />}
    </g>
  );
}

/** The gem: a cut stone floating over its square (drawn over everything, so crates never hide it). */
export function Gem({ x, y, A, className, children }: { x: number; y: number; A: number; className?: string; children?: ReactNode }) {
  const [cx, cy] = iso(x + 0.5, y + 0.5, 0, A);
  return (
    <g transform={`translate(${cx} ${cy - A * 1.12}) scale(${A / 20})`}>
      <g className={className}>
        <g strokeLinejoin="round" stroke="#8d1257" strokeWidth="1.3">
          <path d="M-7.5 -11H7.5L13 -3.5L0 13L-13 -3.5Z" fill="#ff5fa9" />
          <path d="M-7.5 -11H7.5L13 -3.5H-13Z" fill="#ff9fcd" />
        </g>
        <path d="M-7.5 -11L-5 -3.5L0 -11L5 -3.5L7.5 -11H-7.5Z" fill="#ffd9ec" />
        <path d="M5 -3.5H13L0 13Z" fill="#d42a83" />
        <path d="M-5 -3.5H5L0 13Z" fill="#ff7cbb" />
        {children}
      </g>
    </g>
  );
}
