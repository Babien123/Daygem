import { GlyphPath } from "@/games/kit/memory-glyphs";

/** Card art: a viewfinder over a 3 × 3 scene, with a question chip. */
export function SnapshotCover() {
  const items: [number, "star" | "heart" | "circle" | "triangle" | "moon", string][] = [
    [0, "star", "#ffd43b"],
    [2, "heart", "#ff6b6b"],
    [4, "circle", "#4dabf7"],
    [6, "triangle", "#69db7c"],
    [7, "moon", "#b197fc"],
  ];
  const at = (i: number) => ({ x: 52 + (i % 3) * 20, y: 18 + Math.floor(i / 3) * 20 });
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} x={at(i).x} y={at(i).y} width="17" height="17" rx="3.5" fill="#141418" stroke="#26262d" strokeWidth="0.6" />
      ))}
      {items.map(([i, shape, c]) => (
        <g key={i} transform={`translate(${at(i).x + 2.5} ${at(i).y + 2.5}) scale(0.12)`}>
          <GlyphPath shape={shape} fill={c} />
        </g>
      ))}
      <path d="M44 22 v-10 h10 M116 12 h10 v10 M126 70 v10 h-10 M54 80 h-10 v-10" fill="none" stroke="#c98bd9" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
