import type { CSSProperties } from "react";
import { A, Cube, CubePaint, cubesOf, cubeStyles, P, Plate, Shade } from "@/games/blocks/Cubes";
import { faceMatrix, pts } from "@/games/kit/spatial-iso";
import type { Heights, Side } from "./logic";
import s from "./Viewpoint.module.css";

/** Where the eye stands and which way it looks, on the floor. */
function eyeAt(side: Side, n: number): { from: [number, number]; dir: [number, number] } {
  const m = n / 2;
  if (side === "south") return { from: [m, n + 2.3], dir: [0, -1] };
  if (side === "north") return { from: [m, -2.3], dir: [0, 1] };
  if (side === "east") return { from: [n + 2.3, m], dir: [-1, 0] };
  return { from: [-2.3, m], dir: [1, 0] };
}

/** The tower the eye sees the top of in each line across, left to right as it sees them. */
function seen(h: Heights, side: Side): [number, number][] {
  const n = h.length;
  const step = Array.from({ length: n }, (_, i) => i);
  return step.map((i) => {
    // Along this line, nearest the eye first.
    const line = step.map((d): [number, number] =>
      side === "south" ? [i, n - 1 - d] : side === "north" ? [n - 1 - i, d] : side === "east" ? [n - 1 - d, n - 1 - i] : [d, i],
    );
    return line.reduce((best, c) => (h[c[1]]![c[0]]! > h[best[1]]![best[0]]! ? c : best));
  });
}

const OPEN = "M-16.5 0Q0 -17 16.5 0Q0 17 -16.5 0Z";

/**
 * The stack on its plate, and an eye that hovers on the side it is seen from. The sides turned to the eye are gold,
 * as on the cover. When the answer is out, the towers that make the outline light up one after the other.
 */
export function Stack({ heights, side, className, open }: { heights: Heights; side: Side; className?: string; open: boolean }) {
  const n = heights.length;
  const { from, dir } = eyeAt(side, n);
  const tops = seen(heights, side);
  const maxH = Math.max(3, ...heights.flat());
  const [ex, ey] = P(from[0], from[1], 0);
  const [lx, ly] = [(dir[0] - dir[1]) * 6.2, (dir[0] + dir[1]) * 3];
  // The edge of the stack that the eye's light falls on.
  const [c1, c2] = (side === "south" ? [[0, n], [n, n]] : side === "north" ? [[0, 0], [n, 0]] : side === "east" ? [[n, 0], [n, n]] : [[0, 0], [0, n]]) as [[number, number], [number, number]];
  const [mx, my] = P((c1[0] + c2[0]) / 2, (c1[1] + c2[1]) / 2, 0);
  // The far edge of a cube's top, lit when the eye is round the back.
  const rim = side === "north" ? pts(P(0.1, 0.05, 1), P(0.95, 0.05, 1)) : side === "west" ? pts(P(0.05, 0.1, 1), P(0.05, 0.95, 1)) : null;
  const corners = [P(-0.4, n + 0.4, 0), P(n + 0.4, -0.4, 0), P(0, 0, maxH + 0.15), [0, n * A + 24] as const, [ex - 25, ey - 48] as const, [ex + 25, ey + 14] as const];
  const [x0, x1] = [Math.min(...corners.map((c) => c[0])), Math.max(...corners.map((c) => c[0]))];
  const [y0, y1] = [Math.min(...corners.map((c) => c[1])), Math.max(...corners.map((c) => c[1]))];
  return (
    <svg viewBox={`${x0} ${y0} ${x1 - x0} ${y1 - y0}`} className={className} role="img" aria-label={`A stack of cubes, seen from the ${side}`}>
      <CubePaint id="vp" className={s.lilac} />
      <CubePaint id="vpe" className={s.gaze} />
      <CubePaint id="vpg" className={cubeStyles.good} />
      <defs>
        <linearGradient id="vpb" gradientUnits="userSpaceOnUse" x1={ex} y1={ey} x2={mx} y2={my}>
          <stop offset="0" className={s.beamA} />
          <stop offset="1" className={s.beamB} />
        </linearGradient>
      </defs>
      <Plate n={n} />
      <Shade h={heights} />
      <polygon points={pts([ex, ey], P(c1[0], c1[1], 0), P(c2[0], c2[1], 0))} fill="url(#vpb)" />
      {[0, 1].map((i) => (
        <g key={i} transform={faceMatrix([from[0] + dir[0] * (0.95 + i * 0.5), from[1] + dir[1] * (0.95 + i * 0.5), 0], [dir[0], dir[1], 0], [-dir[1], dir[0], 0], A)}>
          <path d="M-0.17 -0.27L0.2 0L-0.17 0.27Z" className={s.ahead} style={{ animationDelay: `${i * 220}ms` }} />
        </g>
      ))}
      <g className={s.lilac}>
        {cubesOf(heights).map(([x, y, z]) => {
          const line = tops.findIndex(([tx, ty]) => tx === x && ty === y);
          return (
            <g key={`${x}-${y}-${z}`} className={s.drop} style={{ animationDelay: `${(x + y) * 35 + z * 60}ms` }}>
              <Cube x={x} y={y} z={z} id="vp" left={side === "south" ? "vpe" : "vp"} right={side === "east" ? "vpe" : "vp"}>
                {rim && <polyline points={rim} className={s.rim} />}
              </Cube>
              {open && line >= 0 && (
                <g className={`${cubeStyles.good} ${s.light}`} style={{ animationDelay: `${180 + line * 170}ms` }}>
                  <Cube x={x} y={y} z={z} id="vpg" />
                </g>
              )}
            </g>
          );
        })}
      </g>
      <g transform={`translate(${ex.toFixed(1)} ${ey.toFixed(1)})`}>
        <ellipse rx="14" ry="7" className={s.pad} />
        <ellipse rx="6" ry="3" fill="#fff" />
        <g transform="translate(0 -27)">
          <g className={s.hover}>
            <path d="M-12 -12.5l-3.4 -5M-4.4 -15.4l-1.3 -5.8M4.4 -15.4l1.3 -5.8M12 -12.5l3.4 -5" className={s.lashes} />
            <path d={OPEN} className={s.white} />
            <g className={s.iris}>
              <circle cx={lx} cy={ly} r="7.6" className={s.irisA} />
              <circle cx={lx} cy={ly} r="4" className={s.pupil} />
              <circle cx={lx - 2.4} cy={ly - 2.8} r="1.9" fill="#fff" />
            </g>
            <path d={OPEN} className={s.lid} />
          </g>
        </g>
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
    <svg viewBox={`${(n - W) / 2 - 0.2} -0.1 ${W + 0.4} ${H + 0.5}`} className={className} aria-hidden>
      <line x1={-0.1} x2={n + 0.1} y1={H + 0.18} y2={H + 0.18} className={s.ground} />
      {cols.map((h, i) => (
        <g key={i} className={s.col} style={{ "--i": i } as CSSProperties}>
          {Array.from({ length: h }, (_, k) => (
            <rect key={k} x={i + 0.045} y={H - k - 1 + 0.045} width="0.91" height="0.91" rx="0.17" className={s.sq} />
          ))}
        </g>
      ))}
    </svg>
  );
}
