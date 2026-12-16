import { GlyphIcon } from "./Glyph";

/** Card art: a 3x3 of flags with one turned. */
export function OddTileCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {Array.from({ length: 9 }, (_, i) => (
        <g key={i} transform={`translate(${50 + (i % 3) * 22} ${17 + Math.floor(i / 3) * 22})`}>
          <rect width="20" height="20" rx="4" fill={i === 5 ? "#21302a" : "#1b1b21"} />
          <g transform={`translate(2 2) scale(0.67)${i === 5 ? " rotate(24 12 12)" : ""}`}>
            <GlyphIcon glyph="flag" color="#8fd0c7" />
          </g>
        </g>
      ))}
    </svg>
  );
}
