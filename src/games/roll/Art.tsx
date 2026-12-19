import { AXES, cross, type Rot, UP, type Vec } from "@/games/kit/spatial-cube";
import { faceMatrix, iso, pts } from "@/games/kit/spatial-iso";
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

/** Pips for a number in a unit square centred on the origin. */
export function Pips({ n, fill = "#1b1b22", r = 0.095 }: { n: number; fill?: string; r?: number }) {
  return (
    <>
      {PIP_AT[n]!.map(([x, y], i) => (
        <circle key={i} cx={x * 0.26} cy={y * 0.26} r={n === 1 ? r * 1.45 : r} fill={n === 1 && fill === "#1b1b22" ? "#d9534c" : fill} />
      ))}
    </>
  );
}

/** Each body face with a fixed in-face frame, so pips turn with the die. */
const FACES = AXES.map((nb) => {
  const u: Vec = Math.abs(nb[2]) === 1 ? [1, 0, 0] : cross(nb, [0, 0, -1]);
  const vb = cross(nb, u);
  return { nb, ub: u, vb, n: PIPS[nb.join(",")]! };
});

function shadeHex(k: number) {
  const c = (base: number) => Math.max(0, Math.min(255, Math.round(base * k)));
  return `rgb(${c(246)}, ${c(243)}, ${c(236)})`;
}

/**
 * The die at square (x, y) with rotation r, part way (t 0..1) through a roll toward dir.
 * Drawn as its visible faces in isometric view.
 */
export function DieSvg({ x, y, r, dir, t, A, lift = 0 }: { x: number; y: number; r: Rot; dir: Vec | null; t: number; A: number; lift?: number }) {
  const centre: V3 = [x + 0.5, y + 0.5, 0.5 + lift];
  const th = dir ? (t * Math.PI) / 2 : 0;
  const k: V3 = dir ? (vcross(UP, dir) as V3) : [0, 0, 1];
  const pivot: V3 = dir ? vadd(vscale(dir, 0.5), [0, 0, -0.5]) : [0, 0, 0];
  const place = (p: V3): V3 => vadd(vadd(centre, pivot), turn(vadd(p, vscale(pivot, -1)), k, th));
  const vec = (v: V3): V3 => turn(v, k, th);
  return (
    <g>
      {FACES.map((f) => {
        const n = vec(applyR(r, f.nb));
        if (n[0] + n[1] + n[2] <= 1e-4) return null;
        const c = place(applyR(r, vscale(f.nb, 0.5)));
        const U = vec(applyR(r, f.ub));
        const V = vec(applyR(r, f.vb));
        const shade = Math.max(0.5, Math.min(1, 0.62 + 0.38 * n[2] + 0.2 * n[1] + 0.04 * n[0]));
        return (
          <g key={f.n} transform={faceMatrix(c, U, V, A)}>
            <rect x="-0.5" y="-0.5" width="1" height="1" rx="0.1" fill={shadeHex(shade)} stroke="#0b0b0e" strokeWidth="1.3" vectorEffect="non-scaling-stroke" />
            <Pips n={f.n} />
          </g>
        );
      })}
    </g>
  );
}

/** A stone block filling square (x, y). */
export function Wall({ x, y, A }: { x: number; y: number; A: number }) {
  const P = (a: number, b: number, c: number) => iso(a, b, c, A);
  const h = 0.8;
  return (
    <g className="roll-wall" stroke="#0b0b0e" strokeWidth="1" strokeLinejoin="round">
      <polygon points={pts(P(x + 1, y, h), P(x + 1, y + 1, h), P(x + 1, y + 1, 0), P(x + 1, y, 0))} fill="#1c1c24" />
      <polygon points={pts(P(x, y + 1, h), P(x + 1, y + 1, h), P(x + 1, y + 1, 0), P(x, y + 1, 0))} fill="#262631" />
      <polygon points={pts(P(x, y, h), P(x + 1, y, h), P(x + 1, y + 1, h), P(x, y + 1, h))} fill="#353542" />
    </g>
  );
}

/** The gem's square: the wanted number printed on the floor. */
export function GemPad({ x, y, want, A }: { x: number; y: number; want: number; A: number }) {
  return (
    <g transform={faceMatrix([x + 0.5, y + 0.5, 0], [0.86, 0, 0], [0, 0.86, 0], A)}>
      <rect x="-0.5" y="-0.5" width="1" height="1" rx="0.14" className="roll-pad" fill="rgba(108, 194, 201, 0.16)" stroke="#6cc2c9" strokeWidth="0.05" strokeDasharray="0.12 0.08" />
      <Pips n={want} fill="#bff3f6" r={0.085} />
    </g>
  );
}

/** The gem: a cut stone floating over its square (drawn over everything, so walls never hide it). */
export function Gem({ x, y, A, won }: { x: number; y: number; A: number; won: boolean }) {
  const [cx, cy] = iso(x + 0.5, y + 0.5, 0, A);
  return (
    <g>
      <g transform={`translate(${cx} ${cy - A * 1.05})`}>
        <g className={won ? "roll-gem roll-gemWon" : "roll-gem"}>
          <g transform="scale(1.35)">
          <polygon points="0,-11 9,-4 0,11 -9,-4" fill="#6cc2c9" stroke="#0b0b0e" strokeWidth="1.2" strokeLinejoin="round" />
          <polygon points="0,-11 9,-4 0,-2 -9,-4" fill="#b9f1f5" />
          <polygon points="0,-2 9,-4 0,11" fill="#3e9aa2" />
          <polygon points="0,-11 9,-4 0,11 -9,-4" fill="none" stroke="#0b0b0e" strokeWidth="1.2" strokeLinejoin="round" />
          </g>
        </g>
      </g>
    </g>
  );
}
