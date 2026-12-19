import type { ReactNode } from "react";
import { faceMatrix } from "@/games/kit/spatial-iso";
import { type Net, oriented, type Shown, COLOURS } from "./logic";

/** Colour faces: fill and a mark that looks the same any way round (so only colour and position matter). */
export const FILLS = ["#6cc2c9", "#f0c866", "#e5675f", "#a597ff", "#6fcf97", "#ec6fd6"];
const PAPER = "#efece5";
const INK = "#16161b";

/** Letters drawn as strokes in a 10 x 10 box, so they sit on a face like print. */
const LETTER_PATHS = [
  "M3.2 8.2 V1.8 H7.2 M3.2 5 H6.4", // F
  "M3 8.2 V1.8 H5.6 Q7.4 1.8 7.4 3.6 Q7.4 5.3 5.6 5.3 H3 M5.4 5.3 L7.5 8.2", // R
  "M7.4 3 Q6.6 1.8 5 1.8 Q2.6 1.8 2.6 5 Q2.6 8.2 5 8.2 Q7.4 8.2 7.4 5.6 V5.2 H5.4", // G
  "M6.4 1.8 V6.2 Q6.4 8.2 4.6 8.2 Q3 8.2 2.8 6.6", // J
  "M3.4 1.8 V8.2 H7.2", // L
  "M3.2 8.2 V1.8 H5.6 Q7.4 1.8 7.4 3.7 Q7.4 5.6 5.6 5.6 H3.2", // P
];

function hex(c: string, k: number) {
  const n = Number.parseInt(c.slice(1), 16);
  const ch = (sh: number) => Math.max(0, Math.min(255, Math.round(((n >> sh) & 255) * k)));
  return `#${[16, 8, 0].map((sh) => ch(sh).toString(16).padStart(2, "0")).join("")}`;
}

/** A symbol's mark, in a unit square centred on the origin. */
export function Mark({ sym }: { sym: number }) {
  if (oriented(sym)) {
    return <path d={LETTER_PATHS[sym - COLOURS]} transform="scale(0.1) translate(-5 -5)" fill="none" stroke={INK} strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round" />;
  }
  const c = "rgba(10, 10, 14, 0.55)";
  switch (sym) {
    case 0:
      return <circle r="0.14" fill={c} />;
    case 1:
      return <circle r="0.18" fill="none" stroke={c} strokeWidth="0.07" />;
    case 2:
      return <path d="M-0.2 0 H0.2 M0 -0.2 V0.2" stroke={c} strokeWidth="0.08" strokeLinecap="round" />;
    case 3:
      return <rect x="-0.14" y="-0.14" width="0.28" height="0.28" rx="0.03" fill={c} />;
    case 4:
      return <path d="M-0.15 -0.15 L0.15 0.15 M0.15 -0.15 L-0.15 0.15" stroke={c} strokeWidth="0.08" strokeLinecap="round" />;
    default:
      return <path d="M0 -0.19 L0.19 0 L0 0.19 L-0.19 0 Z" fill={c} />;
  }
}

const fillOf = (sym: number) => (oriented(sym) ? PAPER : FILLS[sym]!);

/** A flat net. `lit` squares get a ring (the three faces you see, after answering). */
export function NetSvg({ net, lit = [], className }: { net: Net; lit?: number[]; className?: string }) {
  const w = Math.max(...net.map((q) => q.x)) + 1;
  const h = Math.max(...net.map((q) => q.y)) + 1;
  const S = Math.max(w, h, 4);
  return (
    <svg viewBox={`${(w - S) / 2 - 0.15} ${(h - S) / 2 - 0.15} ${S + 0.3} ${S + 0.3}`} className={className} aria-hidden>
      {net.map((q, i) => (
        <g key={i} transform={`translate(${q.x + 0.5} ${q.y + 0.5})`}>
          <rect x="-0.47" y="-0.47" width="0.94" height="0.94" rx="0.07" fill={fillOf(q.sym)} />
          <g transform={`rotate(${q.turn * 90})`}>
            <Mark sym={q.sym} />
          </g>
          {lit.includes(i) && <rect x="-0.47" y="-0.47" width="0.94" height="0.94" rx="0.07" fill="none" stroke="#fff" strokeWidth="0.09" className="lit" />}
        </g>
      ))}
    </svg>
  );
}

const SHADE: Record<string, number> = { "0,0,1": 1, "0,1,0": 0.8, "1,0,0": 0.62 };

/** The cube in isometric view, with its three visible faces printed. */
export function CubeSvg({ shown, className, children }: { shown: Shown[]; className?: string; children?: ReactNode }) {
  const A = 50;
  return (
    <svg viewBox="-58 -56 116 118" className={className} role="img" aria-label="A cube with three faces showing">
      <ellipse cx="0" cy="52" rx="46" ry="8" fill="rgba(0,0,0,0.45)" />
      <g>
        {shown.map((f) => {
          const c: [number, number, number] = [0.5 * f.n[0], 0.5 * f.n[1], 0.5 * f.n[2]];
          const k = SHADE[f.n.join(",")] ?? 1;
          return (
            <g key={f.n.join(",")} transform={faceMatrix(c, f.u, f.v, A)}>
              <rect x="-0.5" y="-0.5" width="1" height="1" fill={hex(fillOf(f.sym), k)} stroke="#0b0b0e" strokeWidth="1.4" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
              <g opacity={k < 1 ? 0.92 : 1}>
                <Mark sym={f.sym} />
              </g>
            </g>
          );
        })}
      </g>
      {children}
    </svg>
  );
}
