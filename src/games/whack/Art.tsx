import type { Kind } from "./logic";

/** Each cut from lightest to darkest: table, light facets, body, shade. */
const CUTS = {
  gold: ["#fffbe0", "#ffe98a", "#ffc21f", "#c47a08"],
  pink: ["#fff0f8", "#ffb8dc", "#ff5fab", "#b8206e"],
  ice: ["#eefaff", "#aee9ff", "#35bdf2", "#0b6fb8"],
  green: ["#f0fff8", "#a5ffdb", "#2fe0a0", "#0a8a5a"],
} as const;
export type Cut = keyof typeof CUTS;
const PLAIN = ["pink", "ice", "green"] as const;

/** Plain gems take turns in three colours. Gold is only ever the gold one, and violet is left out: too close to a bomb. */
export const cutOf = (kind: Kind, index: number): Cut => (kind === "gold" ? "gold" : PLAIN[index % PLAIN.length]!);
export const lightOf = (cut: Cut): string => CUTS[cut][2];

/** The gem on the cover: a wide table, a point that stands in the hole. */
export function Gem({ cut }: { cut: Cut }) {
  const [table, light, body, shade] = CUTS[cut];
  return (
    <svg viewBox="-11 -11.4 22 24.4" aria-hidden>
      <path d="M-10,-4 L-5,-10 L5,-10 L10,-4 L0,12Z" fill={body} stroke={shade} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M-5,-10 L5,-10 L3,-4 L-3,-4Z" fill={table} />
      <path d="M-10,-4 L-5,-10 L-3,-4Z" fill={light} />
      <path d="M-3,-4 L3,-4 L0,12Z" fill={light} />
      <path d="M3,-4 L10,-4 L0,12Z" fill={shade} />
      <path d="M-10,-4 L-5,-10 L5,-10" fill="none" stroke="#fff" strokeWidth="0.7" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M-7.6,-3 L-3.6,3.6" stroke="#fff" strokeWidth="0.9" strokeLinecap="round" opacity="0.75" />
      {cut === "gold" && <path d="M7,-11 l1,2.7 l2.7,1 l-2.7,1 l-1,2.7 l-1,-2.7 l-2.7,-1 l2.7,-1Z" fill="#fff" />}
    </svg>
  );
}

export function Bomb({ spark }: { spark?: string }) {
  return (
    <svg viewBox="-13 -18 26 30" aria-hidden>
      <defs>
        <radialGradient id="whack-bomb" cx="34%" cy="26%" r="84%">
          <stop offset="0" stopColor="#a9b0ff" />
          <stop offset="0.34" stopColor="#5a55dc" />
          <stop offset="1" stopColor="#2b1f92" />
        </radialGradient>
      </defs>
      <path d="M-3.4,-10.6 h6.8 v3.4 h-6.8z" fill="#6f6af0" stroke="#ff4b3a" strokeWidth="1.1" strokeLinejoin="round" />
      <path d="M0,-10.6 q0.6,-4.4 5.4,-4.6" fill="none" stroke="#ffe0a6" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="0" cy="1.4" r="9.7" fill="url(#whack-bomb)" stroke="#ff4b3a" strokeWidth="1.8" />
      <ellipse cx="-3.8" cy="-2.7" rx="3" ry="1.7" fill="#fff" opacity="0.85" transform="rotate(-36 -3.8 -2.7)" />
      {/* a skull's worth of warning in one stroke: a cross that reads at any size */}
      <path d="M-2.7,0.9 L2.7,6.3 M2.7,0.9 L-2.7,6.3" stroke="#ff7a62" strokeWidth="2" strokeLinecap="round" />
      <g className={spark}>
        <path d="M6.2,-19 l1.1,2.7 l2.9,1.1 l-2.9,1.1 l-1.1,2.9 l-1.1,-2.9 l-2.9,-1.1 l2.9,-1.1Z" fill="#ffd34d" />
        <circle cx="6.2" cy="-15.2" r="1.5" fill="#fff" />
      </g>
    </svg>
  );
}
