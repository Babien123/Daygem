import { GlyphPath } from "@/games/kit/memory-glyphs";

/** Card art: a small deck, the top card a blue moon swiping right towards "seen". */
export function SeenItCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect x="52" y="16" width="44" height="58" rx="8" fill="#17171b" stroke="#2e2e36" transform="rotate(-6 74 45)" />
      <g transform="translate(64 0) rotate(10 32 50)">
        <rect x="4" y="18" width="48" height="62" rx="9" fill="#1d1d23" stroke="#4fbf8b" strokeWidth="1.2" />
        <g transform="translate(9 30) scale(0.38)">
          <GlyphPath shape="moon" fill="#4dabf7" />
        </g>
      </g>
      <path d="M128 52 h14 m-5 -5 l5 5 -5 5" stroke="#4fbf8b" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M34 52 h-14 m5 -5 l-5 5 5 5" stroke="#c98bd9" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity="0.5" />
    </svg>
  );
}
