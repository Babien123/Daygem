/*
 * Shared symbol art for the memory games (Pairs, Seen It, Snapshot): bold, simple shapes in clear
 * colours, drawn in a 100 × 100 box. Pure data + one tiny SVG component, no game state.
 */

export const GLYPH_SHAPES = ["circle", "square", "triangle", "star", "heart", "diamond", "hexagon", "moon", "bolt", "plus", "drop", "ring"] as const;
export type GlyphShape = (typeof GLYPH_SHAPES)[number];

export const GLYPH_COLOURS = [
  { id: "red", hex: "#ff5d5d" },
  { id: "orange", hex: "#ff9f43" },
  { id: "yellow", hex: "#ffe066" },
  { id: "green", hex: "#5fd98a" },
  { id: "blue", hex: "#4dabf7" },
  { id: "purple", hex: "#a98bff" },
  { id: "pink", hex: "#ff7fc8" },
] as const;
export type GlyphColour = (typeof GLYPH_COLOURS)[number]["id"];
export const GLYPH_HEX: Record<GlyphColour, string> = Object.fromEntries(GLYPH_COLOURS.map((c) => [c.id, c.hex])) as Record<GlyphColour, string>;

export const SHAPE_LABEL: Record<GlyphShape, string> = {
  circle: "circle",
  square: "square",
  triangle: "triangle",
  star: "star",
  heart: "heart",
  diamond: "diamond",
  hexagon: "hexagon",
  moon: "moon",
  bolt: "bolt",
  plus: "cross",
  drop: "drop",
  ring: "ring",
};

function polygon(n: number, r: number, cx = 50, cy = 50, rot = -90, inner?: number) {
  const pts: string[] = [];
  const total = inner ? n * 2 : n;
  for (let i = 0; i < total; i++) {
    const rr = inner && i % 2 ? inner : r;
    const a = ((rot + (360 / total) * i) * Math.PI) / 180;
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(2)} ${(cy + rr * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join(" L")} Z`;
}

const PATHS: Record<Exclude<GlyphShape, "circle" | "ring">, string> = {
  square: "M26 18 H74 Q82 18 82 26 V74 Q82 82 74 82 H26 Q18 82 18 74 V26 Q18 18 26 18 Z",
  triangle: "M50 13 L88 81 H12 Z",
  star: polygon(5, 41, 50, 54, -90, 18),
  heart: "M50 86 C22 66 10 50 13 33 C16 17 39 12 50 29 C61 12 84 17 87 33 C90 50 78 66 50 86 Z",
  diamond: "M50 9 L86 50 L50 91 L14 50 Z",
  hexagon: polygon(6, 39, 50, 50, -90),
  moon: "M46 14 A36 36 0 1 0 79.23 63.84 A30 30 0 0 1 46 14 Z",
  bolt: "M59 8 L22 56 H46 L39 92 L79 41 H55 Z",
  plus: "M37 14 H63 V37 H86 V63 H63 V86 H37 V63 H14 V37 H37 Z",
  drop: "M50 9 C61 26 81 44 81 61 A31 31 0 0 1 19 61 C19 44 39 26 50 9 Z",
};

/** The bare shape, for use inside another SVG (covers). `fill` may be a colour or a url(). */
export function GlyphPath({ shape, fill }: { shape: GlyphShape; fill: string }) {
  if (shape === "circle") return <circle cx="50" cy="50" r="36" fill={fill} />;
  if (shape === "ring") return <circle cx="50" cy="50" r="29" fill="none" stroke={fill} strokeWidth="15" />;
  return <path d={PATHS[shape]} fill={fill} stroke={fill} strokeWidth="5" strokeLinejoin="round" />;
}

/** A glossy symbol: the shape in its colour, with a soft top light. */
export function Glyph({ shape, colour, size, className }: { shape: GlyphShape; colour: string; size?: number | string; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} aria-hidden style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id="mg-gloss" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.5" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.06" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.12" />
        </linearGradient>
      </defs>
      <GlyphPath shape={shape} fill={colour} />
      <GlyphPath shape={shape} fill="url(#mg-gloss)" />
    </svg>
  );
}
