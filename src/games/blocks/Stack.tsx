import type React from "react";
import type { Heights } from "./logic";

const A = 20;
const P = (x: number, y: number, z: number) => [(x - y) * A, ((x + y) * A) / 2 - z * A] as const;
const pts = (...ps: (readonly [number, number])[]) => ps.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(" ");

/** An isometric drawing of a heightmap. +x goes down-right, +y down-left, columns drawn back to front. */
export function Stack({ heights, tone = "idle", className, style, frame }: { heights: Heights; tone?: "idle" | "right" | "wrong"; className?: string; style?: React.CSSProperties; /** Position inside a parent <svg> (the cover). */ frame?: { x: string; y: string; width: string; height: string } }) {
  const n = heights.length;
  const cubes: [number, number, number][] = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let z = 0; z < heights[y]![x]!; z++) cubes.push([x, y, z]);
  cubes.sort((a, b) => a[0] + a[1] + a[2] - (b[0] + b[1] + b[2]) || a[2] - b[2]);
  const maxH = Math.max(3, ...heights.flat());
  const minX = -n * A - 4;
  const minY = -maxH * A - 4;
  const w = 2 * n * A + 8;
  const h = n * A + maxH * A + 8;
  return (
    <svg viewBox={`${minX} ${minY} ${w} ${h}`} {...frame} className={className} style={style} data-tone={tone} role="img" aria-label="A stack of cubes">
      <polygon points={pts(P(0, 0, 0), P(n, 0, 0), P(n, n, 0), P(0, n, 0))} fill="var(--blocks-floor)" stroke="var(--blocks-grid)" strokeWidth="1" />
      {Array.from({ length: n - 1 }, (_, k) => (
        <g key={k} stroke="var(--blocks-grid)" strokeWidth="0.8">
          <line x1={P(k + 1, 0, 0)[0]} y1={P(k + 1, 0, 0)[1]} x2={P(k + 1, n, 0)[0]} y2={P(k + 1, n, 0)[1]} />
          <line x1={P(0, k + 1, 0)[0]} y1={P(0, k + 1, 0)[1]} x2={P(n, k + 1, 0)[0]} y2={P(n, k + 1, 0)[1]} />
        </g>
      ))}
      {cubes.map(([x, y, z]) => (
        <g key={`${x}-${y}-${z}`} strokeWidth="1.1" strokeLinejoin="round" stroke="var(--blocks-edge)" className="cube" style={{ animationDelay: `${(x + y) * 40 + z * 70}ms` }}>
          <polygon points={pts(P(x + 1, y, z + 1), P(x + 1, y + 1, z + 1), P(x + 1, y + 1, z), P(x + 1, y, z))} fill="var(--blocks-right)" />
          <polygon points={pts(P(x, y + 1, z + 1), P(x + 1, y + 1, z + 1), P(x + 1, y + 1, z), P(x, y + 1, z))} fill="var(--blocks-left)" />
          <polygon points={pts(P(x, y, z + 1), P(x + 1, y, z + 1), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1))} fill="var(--blocks-top)" />
        </g>
      ))}
    </svg>
  );
}
