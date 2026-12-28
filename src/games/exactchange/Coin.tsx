/** The four coins of the day, smallest value first: copper, silver, gold and rose gold. */
const METALS = [
  { hi: "#ffb58a", a: "#f59a60", b: "#c55a28", lo: "#7c3010", line: "#ffd9bd" },
  { hi: "#b3cde6", a: "#a3c1de", b: "#6e92b9", lo: "#365479", line: "#f2f9ff" },
  { hi: "#ffc94a", a: "#ffbf33", b: "#e08a0e", lo: "#8f4a06", line: "#fff0bd" },
  { hi: "#ffa3b8", a: "#ff8ba6", b: "#d8386c", lo: "#84113d", line: "#ffe0e9" },
] as const;

/** Little notches along the edge you can see, below the face. */
const NOTCHES = Array.from({ length: 17 }, (_, i) => {
  const t = ((18 + i * 9) * Math.PI) / 180;
  return `M${(50 + 47 * Math.cos(t)).toFixed(1)} ${(49 + 47 * Math.sin(t)).toFixed(1)}v7.5`;
}).join("");

/** The paints and shapes for every coin on the page. Put it once somewhere before them. */
export function CoinDefs({ className }: { className?: string }) {
  return (
    <svg width="0" height="0" className={className} aria-hidden focusable="false">
      <defs>
        {METALS.map((m, i) => (
          <g key={i}>
            <linearGradient id={`xc-rim-${i}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor={m.hi} />
              <stop offset="1" stopColor={m.b} />
            </linearGradient>
            <linearGradient id={`xc-face-${i}`} x1="0" y1="0" x2="0.35" y2="1">
              <stop offset="0" stopColor={m.a} />
              <stop offset="1" stopColor={m.b} />
            </linearGradient>
            <symbol id={`xc-edge-${i}`} viewBox="0 0 100 106" overflow="visible">
              <circle cx="50" cy="56.5" r="47" fill={m.lo} />
              <path d={NOTCHES} stroke={m.b} strokeWidth="3.4" strokeLinecap="round" />
              <circle cx="50" cy="49" r="47" fill={m.b} />
            </symbol>
            <symbol id={`xc-coin-${i}`} viewBox="0 0 100 106" overflow="visible">
              <circle cx="50" cy="56.5" r="47" fill={m.lo} />
              <path d={NOTCHES} stroke={m.b} strokeWidth="3.4" strokeLinecap="round" />
              <circle cx="50" cy="49" r="47" fill={`url(#xc-rim-${i})`} />
              <circle cx="50" cy="49" r="46" fill="none" stroke={m.line} strokeWidth="1.8" opacity=".8" />
              <circle cx="50" cy="50.5" r="36.5" fill={m.lo} opacity=".55" />
              <circle cx="50" cy="49" r="36.5" fill={`url(#xc-face-${i})`} />
              <circle cx="50" cy="49" r="41.4" fill="none" stroke={m.line} strokeWidth="2.6" strokeDasharray="0.1 6.4" strokeLinecap="round" opacity=".75" />
              <path d="M21 41A31 31 0 0 1 45 18.5" fill="none" stroke="#fff" strokeWidth="4.4" strokeLinecap="round" opacity=".7" />
            </symbol>
          </g>
        ))}
      </defs>
    </svg>
  );
}

/** A coin, seen a little from above. `pile` more of them lie under it. */
export function Coin({ value, metal, pile = 0, className }: { value: number; metal: number; pile?: number; className?: string }) {
  const m = METALS[metal]!;
  return (
    <svg viewBox={`0 0 100 ${106 + pile * 9.5}`} className={className} aria-hidden focusable="false">
      {Array.from({ length: pile }, (_, i) => (
        <use key={i} href={`#xc-edge-${metal}`} x={i % 2 ? 1.6 : -1.4} y={(pile - i) * 9.5} width="100" height="106" />
      ))}
      <use href={`#xc-coin-${metal}`} width="100" height="106" />
      <text x="50" y="64" fontSize={value > 9 ? 40 : 45} textAnchor="middle" fill="#fff" stroke={m.lo} strokeWidth="6.5" strokeLinejoin="round" paintOrder="stroke">
        {value}
      </text>
    </svg>
  );
}
