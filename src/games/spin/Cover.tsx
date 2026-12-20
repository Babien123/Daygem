import { GlyphPath } from "@/games/kit/memory-glyphs";

/** Card art: a 3×3 board, tilted mid-turn, with a turn arrow and two symbols face up. */
export function SpinCover() {
  const tiles = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) tiles.push({ r, c });
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <g transform="rotate(-16 80 52)">
        <rect x="44" y="16" width="72" height="72" rx="10" fill="#1c1a24" stroke="#3a3647" />
        {tiles.map(({ r, c }) => (
          <rect key={`${r}${c}`} x={49 + c * 22.5} y={21 + r * 22.5} width="18" height="18" rx="4" fill={(r === 0 && c === 2) || (r === 2 && c === 0) ? "#2b2934" : "#2a2635"} />
        ))}
        <g transform="translate(94 21) scale(0.18)"><GlyphPath shape="star" fill="#ffe066" /></g>
        <g transform="translate(49 66) scale(0.18)"><GlyphPath shape="heart" fill="#ff5d5d" /></g>
        <path d="M44 34 V26 a10 10 0 0 1 10 -10 H62" fill="none" stroke="#c98bd9" strokeWidth="3" strokeLinecap="round" />
      </g>
      <path d="M132 30 a34 34 0 0 1 4 34" fill="none" stroke="#c98bd9" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
      <path d="M130 60 l6 6 4 -8" fill="none" stroke="#c98bd9" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" opacity="0.85" />
    </svg>
  );
}
