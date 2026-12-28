import { KIND, kind, place } from "./periodic";
import s from "./Elements.module.css";

/** The gold tile lifted out of the table, and the table itself. Pale gold and brown letters: SVG, so phones that darken pages leave them alone. */

/** How wide a word is set at size 1: an m takes three times the room of an i. */
const wide = (text: string) => [...text].reduce((sum, c) => sum + (/[mwMW]/.test(c) ? 0.9 : /[iljtfrI]/.test(c) ? 0.36 : /[A-Z]/.test(c) ? 0.68 : 0.57), 0);

export function Tile({ number, symbol, name }: { number: number; symbol: string | null; name: string | null }) {
  const under = name ?? "? ? ?";
  return (
    <svg className={s.face} viewBox="-72 -82 144 172" aria-hidden>
      <defs>
        <linearGradient id="element-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f59a1a" stopOpacity="0" />
          <stop offset="0.38" stopColor="#f59a1a" stopOpacity="0.45" />
          <stop offset="1" stopColor="#f28a10" />
        </linearGradient>
        <clipPath id="element-edge">
          <rect x="-70" y="-80" width="140" height="160" rx="19" />
        </clipPath>
      </defs>
      <rect x="-70" y="-71" width="140" height="160" rx="19" fill="#b85c06" />
      {/* Pale gold first and its shade on top: phones that force dark pages turn pale stops in a gradient black. */}
      <rect x="-70" y="-80" width="140" height="160" rx="19" fill="#fff0a0" />
      <rect x="-70" y="-80" width="140" height="160" rx="19" fill="url(#element-gold)" stroke="#fff8d8" strokeWidth="2.4" />
      <path d="M-86 24L24-96H58L-86 62ZM-86 78L74-96H84L-86 90Z" clipPath="url(#element-edge)" fill="#fff" opacity="0.26" />
      <rect x="-61" y="-71" width="122" height="142" rx="13" fill="none" stroke="#a85408" strokeWidth="1.5" opacity="0.45" />
      <g fill="#7a3604">
        <text x="-52" y="-44" fontSize="25" fontWeight="800">
          {number}
        </text>
        <text y="27" textAnchor="middle" fontSize={symbol && wide(symbol) > 1.35 ? 74 : 84} fontWeight="850" letterSpacing="-2" opacity={symbol ? 1 : 0.55}>
          {symbol ?? "?"}
        </text>
        <text y="58" textAnchor="middle" fontSize={Math.min(20, 112 / wide(under))} fontWeight="800" opacity={name ? 1 : 0.6}>
          {under}
        </text>
      </g>
    </svg>
  );
}

const CELLS = Array.from({ length: 118 }, (_, i) => {
  const z = i + 1;
  const { col, row } = place(z);
  return { z, x: col * 10, y: row * 7.4 + (row > 6 ? 2.6 : 0), color: KIND[kind(z)].color };
});

/** Everything answered right stays lit in the table; the element of the round flies down to its own place. */
export function Table({ found, current, right }: { found: Map<number, string>; current: number | null; right?: boolean }) {
  const here = CELLS[(current ?? 1) - 1]!;
  return (
    <svg className={s.table} viewBox="-1 -1 181.500 70" aria-hidden>
      {CELLS.map(({ z, x, y, color }) => {
        const lit = found.has(z) && z !== current;
        return (
          <g key={z} transform={`translate(${x} ${y})`}>
            <rect width="9" height="6.6" rx="1.5" fill={lit ? "#ffd24a" : color} opacity={lit ? 1 : 0.62} />
            {lit && (
              <text x="4.5" y="4.9" textAnchor="middle" fontSize="4.4" fontWeight="850" fill="#7a3604">
                {found.get(z)}
              </text>
            )}
          </g>
        );
      })}
      {current !== null && (
        <g transform={`translate(${here.x + 4.5} ${here.y + 3.3})`}>
          <circle className={s.ripple} r="7" fill="none" stroke={right ? "#ffe27a" : "#ffb0c0"} strokeWidth="1.2" />
          <rect className={s.landing} x="-6" y="-4.8" width="12" height="9.6" rx="2.2" fill={right ? "#ffd24a" : "#ff9a3c"} stroke="#fff" strokeWidth="1.1" style={{ ["--dx" as string]: `${85.5 - here.x}px`, ["--dy" as string]: `${-here.y - 62}px` }} />
        </g>
      )}
    </svg>
  );
}
