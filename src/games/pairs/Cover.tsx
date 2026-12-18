import { GlyphPath } from "@/games/kit/memory-glyphs";

/** Card art: a 4 × 3 board, most cards face down, one matched pair glowing and one card turning. */
export function PairsCover() {
  const open: Record<number, { shape: "star" | "heart"; c: string }> = { 1: { shape: "star", c: "#ffd43b" }, 6: { shape: "star", c: "#ffd43b" }, 8: { shape: "heart", c: "#f783ac" } };
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <defs>
        <linearGradient id="pairs-back" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#4a3559" />
          <stop offset="1" stopColor="#241a2e" />
        </linearGradient>
      </defs>
      {Array.from({ length: 12 }, (_, i) => {
        const x = 34 + (i % 4) * 24;
        const y = 14 + Math.floor(i / 4) * 24;
        const o = open[i];
        return (
          <g key={i}>
            <rect x={x} y={y} width={21} height={21} rx={4} fill={o ? "#1d1d23" : "url(#pairs-back)"} stroke={o && i !== 8 ? o.c : "#c98bd9"} strokeOpacity={o && i !== 8 ? 0.9 : 0.35} strokeWidth="0.8" />
            {o ? (
              <g transform={`translate(${x + 3.5} ${y + 3.5}) scale(0.14)`}>
                <GlyphPath shape={o.shape} fill={o.c} />
              </g>
            ) : (
              <path d={`M${x + 10.5} ${y + 6} l4 4 -4 7 -4 -7z`} fill="none" stroke="#c98bd9" strokeOpacity="0.5" strokeWidth="0.8" />
            )}
          </g>
        );
      })}
    </svg>
  );
}
