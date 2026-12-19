import { faceMatrix, iso, pts } from "@/games/kit/spatial-iso";
import type { Heights, Side } from "./logic";

const A = 20;
const P = (x: number, y: number, z: number) => iso(x, y, z, A);

/** Where the eye stands and which way it looks, on the floor. */
function eyeAt(side: Side, n: number): { from: [number, number]; dir: [number, number] } {
  const m = n / 2;
  if (side === "south") return { from: [m, n + 2.1], dir: [0, -1] };
  if (side === "north") return { from: [m, -2.1], dir: [0, 1] };
  if (side === "east") return { from: [n + 2.1, m], dir: [-1, 0] };
  return { from: [-2.1, m], dir: [1, 0] };
}

/** An isometric stack with an arrow and an eye on the floor showing where it is seen from. */
export function Stack({ heights, side, className, tone = "idle" }: { heights: Heights; side: Side; className?: string; tone?: "idle" | "right" | "wrong" }) {
  const n = heights.length;
  const cubes: [number, number, number][] = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let z = 0; z < heights[y]![x]!; z++) cubes.push([x, y, z]);
  cubes.sort((a, b) => a[0] + a[1] + a[2] - (b[0] + b[1] + b[2]) || a[2] - b[2]);
  const maxH = Math.max(3, ...heights.flat());
  const { from, dir } = eyeAt(side, n);
  const back = side === "north" || side === "west";
  // Arrow drawn flat on the floor: local x along the look direction.
  const arrow = (
    <g transform={faceMatrix([from[0] + dir[0] * 1.15, from[1] + dir[1] * 1.15, 0], [dir[0], dir[1], 0], [-dir[1], dir[0], 0], A)}>
      <path d="M-0.55 -0.15 H0.3 V-0.42 L0.85 0 L0.3 0.42 V0.15 H-0.55 Z" className="vp-arrow" />
    </g>
  );
  const [ex, ey] = P(from[0], from[1], 0);
  const eye = (
    <g transform={`translate(${ex.toFixed(1)} ${(ey - 4).toFixed(1)})`}>
      <g className="vp-eye">
        <circle r="13" className="vp-eyeBg" />
        <path d="M-8.5 0 Q0 -8 8.5 0 Q0 8 -8.5 0 Z" className="vp-eyeWhite" />
        <circle r="3.4" className="vp-pupil" />
      </g>
    </g>
  );
  const corners = [P(0, 0, 0), P(n, n, 0), P(n, 0, 0), P(0, n, 0), P(0, 0, maxH), [ex - 16, ey - 20] as const, [ex + 16, ey + 12] as const];
  const minX = Math.min(...corners.map((c) => c[0])) - 6;
  const maxX = Math.max(...corners.map((c) => c[0])) + 6;
  const minY = Math.min(...corners.map((c) => c[1])) - 6;
  const maxY = Math.max(...corners.map((c) => c[1])) + 6;
  return (
    <svg viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`} className={className} data-tone={tone} role="img" aria-label={`A stack of cubes, seen from the ${side}`}>
      <polygon points={pts(P(0, 0, 0), P(n, 0, 0), P(n, n, 0), P(0, n, 0))} className="vp-floor" />
      {Array.from({ length: n - 1 }, (_, k) => (
        <g key={k} className="vp-grid">
          <line x1={P(k + 1, 0, 0)[0]} y1={P(k + 1, 0, 0)[1]} x2={P(k + 1, n, 0)[0]} y2={P(k + 1, n, 0)[1]} />
          <line x1={P(0, k + 1, 0)[0]} y1={P(0, k + 1, 0)[1]} x2={P(n, k + 1, 0)[0]} y2={P(n, k + 1, 0)[1]} />
        </g>
      ))}
      {cubes.map(([x, y, z]) => (
        <g key={`${x}-${y}-${z}`} className="vp-cube" style={{ animationDelay: `${(x + y) * 35 + z * 60}ms` }}>
          <polygon points={pts(P(x + 1, y, z + 1), P(x + 1, y + 1, z + 1), P(x + 1, y + 1, z), P(x + 1, y, z))} className="vp-east" />
          <polygon points={pts(P(x, y + 1, z + 1), P(x + 1, y + 1, z + 1), P(x + 1, y + 1, z), P(x, y + 1, z))} className="vp-south" />
          <polygon points={pts(P(x, y, z + 1), P(x + 1, y, z + 1), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1))} className="vp-top" />
        </g>
      ))}
      <g className={back ? "vp-behind" : undefined}>
        {arrow}
        {eye}
      </g>
    </svg>
  );
}

/** A flat outline: columns of squares, left to right. */
export function Outline({ cols, maxH, className }: { cols: number[]; maxH: number; className?: string }) {
  const n = cols.length;
  const H = Math.max(maxH, 3);
  const W = Math.max(n, H);
  return (
    <svg viewBox={`${(n - W) / 2 - 0.2} -0.2 ${W + 0.4} ${H + 0.5}`} className={className} aria-hidden>
      <line x1={-0.1} x2={n + 0.1} y1={H + 0.06} y2={H + 0.06} className="vp-ground" />
      {cols.map((h, i) =>
        Array.from({ length: h }, (_, k) => <rect key={`${i}-${k}`} x={i + 0.05} y={H - k - 1 + 0.05} width="0.9" height="0.9" rx="0.1" className="vp-sq" />),
      )}
    </svg>
  );
}
