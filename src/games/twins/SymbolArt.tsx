import { INKS, SHAPES, type Sym } from "./logic";

const DARK = ["#9e231b", "#0f5f99", "#a07a00", "#16854a"];

/** One symbol: a bold shape in one of four far-apart colours, with a dark outline so it holds on any screen. `paint` may be a gradient of its ink. */
export function SymbolArt({ sym, size = "100%", paint }: { sym: Sym; size?: string; paint?: string }) {
  const fill = paint ?? INKS[sym.ink];
  const p = { fill, stroke: DARK[sym.ink], strokeWidth: 4, strokeLinejoin: "round" as const };
  const shape = SHAPES[sym.shape];
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden>
      {shape === "circle" && <circle cx="50" cy="50" r="40" {...p} />}
      {shape === "triangle" && <polygon points="50,8 94,88 6,88" {...p} />}
      {shape === "square" && <rect x="12" y="12" width="76" height="76" rx="8" {...p} />}
      {shape === "diamond" && <polygon points="50,4 96,50 50,96 4,50" {...p} />}
      {shape === "star" && <polygon points="50,4 62,36 96,37 69,58 79,92 50,72 21,92 31,58 4,37 38,36" {...p} />}
      {shape === "hexagon" && <polygon points="50,5 90,27 90,73 50,95 10,73 10,27" {...p} />}
      <ellipse cx="38" cy="32" rx="12" ry="6" fill="#fff" opacity="0.28" transform="rotate(-30 38 32)" />
    </svg>
  );
}
