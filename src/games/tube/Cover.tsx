import { GlyphPath } from "@/games/kit/memory-glyphs";

/** Card art: a gem dropping into a dark sleeved tube, with a "?" over one slot. */
export function TubeCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <defs>
        <linearGradient id="tube-sleeve" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#1d1b26" />
          <stop offset="0.25" stopColor="#3a3647" />
          <stop offset="0.5" stopColor="#2a2734" />
          <stop offset="1" stopColor="#17161e" />
        </linearGradient>
      </defs>
      <rect x="64" y="34" width="32" height="60" rx="8" fill="url(#tube-sleeve)" stroke="#3b3848" />
      <rect x="62" y="32" width="36" height="5" rx="2.5" fill="#4a4658" />
      <rect x="70" y="84" width="20" height="2" rx="1" fill="#c98bd9" opacity="0.7" />
      <g transform="translate(68 4) scale(0.24)"><GlyphPath shape="diamond" fill="#4dabf7" /></g>
      <path d="M80 30 v-2" stroke="#4dabf7" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
      <g transform="translate(22 52) scale(0.22)"><GlyphPath shape="circle" fill="#ff5d5d" /></g>
      <g transform="translate(34 66) scale(0.22)"><GlyphPath shape="square" fill="#5fd98a" /></g>
      <g transform="translate(116 46) scale(0.22)"><GlyphPath shape="triangle" fill="#ffd84d" /></g>
      <circle cx="128" cy="76" r="12" fill="#24222b" stroke="#c98bd9" strokeWidth="1.5" />
      <text x="128" y="81" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="14" fill="#c98bd9">?</text>
    </svg>
  );
}
