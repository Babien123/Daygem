import { INKS, type Shape, SHAPES, type Sym } from "./logic";

const DARK = ["#9e231b", "#0f5f99", "#a07a00", "#16854a"];
const CORNERS = {
  triangle: "50,8 94,88 6,88",
  diamond: "50,4 96,50 50,96 4,50",
  star: "50,4 62,36 96,37 69,58 79,92 50,72 21,92 31,58 4,37 38,36",
  hexagon: "50,5 90,27 90,73 50,95 10,73 10,27",
};

function Outline({ shape, ...paint }: { shape: Shape; fill: string; stroke?: string; strokeWidth?: number; strokeLinejoin?: "round" }) {
  if (shape === "circle") return <circle cx="50" cy="50" r="40" {...paint} />;
  if (shape === "square") return <rect x="12" y="12" width="76" height="76" rx="8" {...paint} />;
  return <polygon points={CORNERS[shape]} {...paint} />;
}

/**
 * One symbol: a bold shape in one of four far-apart colours, with a dark outline so it holds on any screen.
 * `paint` may be a gradient of its ink, over a lighter shade that lies flat `under` it.
 */
export function SymbolArt({ sym, size = "100%", paint, under }: { sym: Sym; size?: string; paint?: string; under?: string }) {
  const shape = SHAPES[sym.shape]!;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden>
      {under && <Outline shape={shape} fill={under} />}
      <Outline shape={shape} fill={paint ?? INKS[sym.ink]!} stroke={DARK[sym.ink]} strokeWidth={4} strokeLinejoin="round" />
      <ellipse cx="38" cy="32" rx="12" ry="6" fill="#fff" opacity="0.28" transform="rotate(-30 38 32)" />
    </svg>
  );
}
