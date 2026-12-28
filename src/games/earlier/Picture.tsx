import type { ReactNode } from "react";
import type { HueId } from "@/components/play/palette";

/**
 * A picture for every event, picked from its words, so two moments in history look like two moments.
 * Drawn on the card's own colour (--c-* from paint()): white and gold in front, the card's tint behind.
 * Sad things get a candle and nothing more.
 */

const W = "#fff";
const G = "#ffd34e";
const O = "#ff9a2e";
const R = "#ff5470";
const T = "rgb(var(--c-t))";
const D = "var(--c-lo)";
const LEAF = "#46dc8e";

/** Star with five points. */
const STAR = "M0-10L2.9-4L9.5-3.1L4.7 1.5L5.9 8.1L0 5L-5.9 8.1L-4.7 1.5L-9.5-3.1L-2.9-4Z";
const sea = <path d="M4 91q7.7-7 15.3 0t15.3 0 15.3 0 15.3 0 15.3 0 15.3 0" fill="none" stroke={T} strokeWidth="4.5" strokeLinecap="round" />;
const twinkle = (
  <path d="M14 20l2 5 5 2-5 2-2 5-2-5-5-2 5-2ZM86 34l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6ZM80 10a2 2 0 1 0 .1 0ZM18 66a2 2 0 1 0 .1 0Z" fill={T} />
);

const ART = {
  crown: (
    <>
      <path d="M17 72L9 32l21 16 20-29 20 29 21-16-8 40Z" fill={G} />
      <path d="M17 72h66v9a5 5 0 0 1-5 5H22a5 5 0 0 1-5-5Z" fill={O} />
      <path d="M9 32l21 16 20-29v53H17Z" fill={W} opacity="0.32" />
      <circle cx="9" cy="30" r="5.5" fill={W} />
      <circle cx="50" cy="16" r="6.5" fill={W} />
      <circle cx="91" cy="30" r="5.5" fill={W} />
      <path d="M50 73.5l5.5 5.5-5.5 5.5-5.5-5.5Z" fill={R} />
      <circle cx="32" cy="79" r="3.4" fill={W} />
      <circle cx="68" cy="79" r="3.4" fill={W} />
    </>
  ),
  swords: (
    <>
      <path d="M50 20c11 8 21 9 27 9 0 27-6 44-27 55-21-11-27-28-27-55 6 0 16-1 27-9Z" fill={R} stroke={W} strokeWidth="4" strokeLinejoin="round" />
      <path d="M50 28v48c-14-9-19-22-20-41 7-1 13-3 20-7Z" fill={W} opacity="0.25" />
      {[-42, 42].map((a) => (
        <g key={a} transform={`rotate(${a} 50 52)`}>
          <path d="M50-2l5.5 10v50h-11V8Z" fill={W} />
          <path d="M50-2l5.5 10v50H50Z" fill={T} />
          <path d="M36 58h28v6.5H36Z" fill={G} />
          <path d="M46.5 64.5h7V82h-7Z" fill={O} />
          <circle cx="50" cy="86" r="5" fill={G} />
        </g>
      ))}
    </>
  ),
  ship: (
    <>
      <path d="M50 10v58" stroke={O} strokeWidth="4" strokeLinecap="round" />
      <path d="M54 17c20 6 28 22 26 43H54Z" fill={W} />
      <path d="M46 24C30 30 22 43 21 60h25Z" fill={T} />
      <path d="M50 7l17 5.5L50 18Z" fill={R} />
      <path d="M10 66h80c-3 14-11 22-22 22H32C21 88 13 80 10 66Z" fill={O} />
      <path d="M10 66h80l-1.5 6h-77Z" fill={G} />
      <path d="M31 80a3 3 0 1 0 .1 0ZM50 80a3 3 0 1 0 .1 0ZM69 80a3 3 0 1 0 .1 0Z" fill={W} />
      {sea}
    </>
  ),
  steamer: (
    <>
      {[25, 38.5, 52, 65.5].map((x) => (
        <g key={x}>
          <path d={`M${x} 27h8.5v26H${x}Z`} fill={O} />
          <path d={`M${x} 27h8.5v7H${x}Z`} fill={W} />
        </g>
      ))}
      <path d="M33 18a6 6 0 0 1 11-3 7 7 0 0 1 13-1 5 5 0 0 1 8 4Z" fill={T} opacity="0.8" />
      <path d="M18 50h64v14H18Z" fill={W} />
      <path d="M4 62h92L86 88H20Z" fill={R} />
      <path d="M4 62h92l-1.8 5H6.5Z" fill={W} />
      <path d="M26 57h48" stroke={G} strokeWidth="3.5" strokeDasharray="4 5" />
      {sea}
    </>
  ),
  candle: (
    <>
      <circle cx="50" cy="28" r="27" fill={G} opacity="0.22" />
      <circle cx="50" cy="28" r="18" fill={G} opacity="0.3" />
      <path d="M39 46c5 3 17 3 22 0v38H39Z" fill={W} />
      <path d="M52 47c4 0 7 0 9-1v38h-9Z" fill={T} />
      <path d="M39 46c5 3 17 3 22 0v11c0 4-5 4-5 0-1-4-4-3-4 1v5c0 4-5 4-5 0v-6c-1-4-8-2-8-6Z" fill={W} />
      <path d="M50 47v-9" stroke={D} strokeWidth="3" strokeLinecap="round" />
      <path d="M50 8c9 11 11 17 11 22a11 11 0 0 1-22 0c0-5 2-11 11-22Z" fill={O} />
      <path d="M50 20c5 6 6 9 6 12a6 6 0 0 1-12 0c0-3 1-6 6-12Z" fill="#fff2b0" />
      <path d="M24 82h52c0 7-6 11-13 11H37c-7 0-13-4-13-11Z" fill={G} />
    </>
  ),
  rocket: (
    <>
      {twinkle}
      <g transform="rotate(18 50 50)">
        <path d="M41 68c0 14 5 20 9 29 4-9 9-15 9-29Z" fill={O} />
        <path d="M45 68c0 9 3 13 5 19 2-6 5-10 5-19Z" fill="#fff2b0" />
        <path d="M37 46L20 70l17-4ZM63 46l17 24-17-4Z" fill={R} />
        <path d="M50 3c17 16 19 45 13 67H37C31 48 33 19 50 3Z" fill={W} />
        <path d="M50 3c17 16 19 45 13 67H50Z" fill={T} />
        <path d="M50 3c6 6 10 13 12.5 21h-25C40 16 44 9 50 3Z" fill={R} />
        <circle cx="50" cy="39" r="8.5" fill={D} stroke={G} strokeWidth="3.5" />
      </g>
    </>
  ),
  planet: (
    <>
      {twinkle}
      <g transform="rotate(-20 50 52)">
        <path d="M4 52a46 14 0 0 1 92 0" fill="none" stroke={T} strokeWidth="6" />
        <circle cx="50" cy="52" r="27" fill={G} />
        <path d="M26 40a27 27 0 0 1 48 0ZM23.5 56h53a27 27 0 0 1-3 9h-47a27 27 0 0 1-3-9Z" fill={O} />
        <path d="M4 52a46 14 0 0 0 92 0" fill="none" stroke={W} strokeWidth="6" />
      </g>
    </>
  ),
  medal: (
    <>
      <path d="M26 5h17l13 32H41Z" fill={R} />
      <path d="M74 5H57L44 37h15Z" fill={W} />
      <circle cx="50" cy="63" r="29" fill={O} />
      <circle cx="50" cy="61" r="29" fill={G} />
      <circle cx="50" cy="61" r="21.5" fill="none" stroke={O} strokeWidth="3" />
      <path d={STAR} transform="translate(50 61.5) scale(1.55)" fill={W} />
    </>
  ),
  music: (
    <>
      <path d="M38 76V23l42-10v52" fill="none" stroke={W} strokeWidth="7" strokeLinejoin="round" />
      <path d="M34.5 20l49-11.5v15l-49 11.5Z" fill={W} />
      <ellipse cx="28" cy="76" rx="14" ry="10.5" transform="rotate(-18 28 76)" fill={G} />
      <ellipse cx="70" cy="66" rx="14" ry="10.5" transform="rotate(-18 70 66)" fill={G} />
      <path d="M12 22c5 3 5 9 1 13M90 84c-4-4-3-9 2-11" fill="none" stroke={T} strokeWidth="4.5" strokeLinecap="round" />
    </>
  ),
  film: (
    <>
      <path d="M12 42h76v41a7 7 0 0 1-7 7H19a7 7 0 0 1-7-7Z" fill={W} />
      <path d="M12 42h76v12H12Z" fill={D} />
      <g transform="rotate(-11 13 42)">
        <path d="M12 26h76v14H12Z" fill={D} />
        <path d="M20 26h12l-9 14H12v-2ZM44 26h12l-9 14H35ZM68 26h12l-9 14H59Z" fill={W} />
      </g>
      <path d="M20 42h12l-8 12H12ZM44 42h12l-8 12H36ZM68 42h12l-8 12H60Z" fill={W} />
      <path d="M43 61l19 11-19 11Z" fill={R} stroke={R} strokeWidth="4" strokeLinejoin="round" />
    </>
  ),
  bridge: (
    <>
      <circle cx="50" cy="42" r="16" fill={G} />
      <path d="M27 12h8v70h-8ZM65 12h8v70h-8Z" fill={R} />
      <path d="M27 24h8v5h-8ZM27 40h8v5h-8ZM65 24h8v5h-8ZM65 40h8v5h-8Z" fill={W} />
      <path d="M1 60Q22 52 31 14Q50 74 69 14Q78 52 99 60" fill="none" stroke={W} strokeWidth="3.5" />
      <path d="M12 56v8M20 47v17M41 40v24M50 45v19M59 40v24M80 47v17M88 56v8" stroke={T} strokeWidth="2.2" />
      <path d="M0 62h100v8H0Z" fill={W} />
      {sea}
    </>
  ),
  train: (
    <>
      <path d="M27 13a7 7 0 0 1 12-4 8 8 0 0 1 15 2 7 7 0 0 1 9 10 6 6 0 0 1-8 5H31a7 7 0 0 1-4-13Z" fill={T} opacity="0.85" />
      <path d="M22 32h12v14H22ZM19 29h18v5H19Z" fill={G} />
      <path d="M14 44h48v26H14a7 7 0 0 1-3-6V50a7 7 0 0 1 3-6Z" fill={W} />
      <path d="M58 32h30v38H58Z" fill={R} />
      <path d="M54 27h38v7H54Z" fill={G} />
      <path d="M65 41h16v13H65Z" fill={T} />
      <path d="M28 44h5v26h-5ZM44 44h5v26h-5Z" fill={G} />
      <path d="M8 68h84v7H8Z" fill={D} />
      {[24, 48, 76].map((x) => (
        <g key={x}>
          <circle cx={x} cy="79" r="10.5" fill={G} />
          <circle cx={x} cy="79" r="4" fill={D} />
        </g>
      ))}
      <path d="M2 91h96" stroke={T} strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  car: (
    <>
      <path d="M30 26h44a5 5 0 0 1 5 5v3H28v-5Z" fill={W} />
      <path d="M35 34v22M73 34v22" stroke={W} strokeWidth="4" />
      <path d="M38 36h16v18H38Z" fill={T} />
      <path d="M8 54h28l5-2h43l6 8v12H8a4 4 0 0 1-4-4V58a4 4 0 0 1 4-4Z" fill={R} />
      <path d="M4 60h86v4H4Z" fill={W} opacity="0.4" />
      <circle cx="7" cy="58" r="6" fill={G} />
      {[24, 76].map((x) => (
        <g key={x}>
          <circle cx={x} cy="76" r="14.5" fill={D} />
          <circle cx={x} cy="76" r="11" fill={G} />
          <path d={`M${x} 65v22M${x - 11} 76h22M${x - 8} 68l16 16M${x + 8} 68l-16 16`} stroke={D} strokeWidth="2" />
          <circle cx={x} cy="76" r="4" fill={W} />
        </g>
      ))}
      <path d="M4 92h92" stroke={T} strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  plane: (
    <>
      <path d="M12 74a7 7 0 0 1 8-8 9 9 0 0 1 17 1 7 7 0 0 1 3 13H18a6 6 0 0 1-6-6ZM64 22a5 5 0 0 1 6-6 8 8 0 0 1 15 1 6 6 0 0 1 2 11H68a5 5 0 0 1-4-6Z" fill={T} opacity="0.6" />
      <g transform="rotate(-12 50 50)">
        <path d="M22 38v22M34 38v22M66 38v22M78 38v22" stroke={G} strokeWidth="3" />
        <path d="M6 31h88a4 4 0 0 1 0 8H6a4 4 0 0 1 0-8Z" fill={W} />
        <path d="M10 57h80a4 4 0 0 1 0 8H10a4 4 0 0 1 0-8Z" fill={R} />
        <circle cx="50" cy="49" r="14" fill={G} />
        <circle cx="50" cy="49" r="8" fill={O} />
        <path d="M50 49c-5-9-5-20-1-26 5 7 5 18 1 26ZM50 49c5 9 5 20 1 26-5-7-5-18-1-26Z" fill={W} />
        <circle cx="50" cy="49" r="3.6" fill={D} />
      </g>
    </>
  ),
  balloon: (
    <>
      <path d="M40 70l3 12M60 70l-3 12M50 70v12" stroke={W} strokeWidth="2.4" />
      <path d="M50 4c22 0 34 15 34 32 0 17-15 26-24 36H40C31 62 16 53 16 36 16 19 28 4 50 4Z" fill={R} />
      <path d="M50 4c-9 0-14 15-14 32 0 17 5 26 8 36h12c3-10 8-19 8-36C64 19 59 4 50 4Z" fill={W} />
      <path d="M50 4c-4 0-6 15-6 32 0 17 3 26 4 36h4c1-10 4-19 4-36C56 19 54 4 50 4Z" fill={G} />
      <path d="M41 81h18v10a4 4 0 0 1-4 4H45a4 4 0 0 1-4-4Z" fill={O} />
      <path d="M41 81h18v4H41Z" fill={G} />
    </>
  ),
  bulb: (
    <>
      <path d="M50 1v8M17 14l6 6M83 14l-6 6M5 44h8M95 44h-8" stroke={T} strokeWidth="4.5" strokeLinecap="round" />
      <path d="M50 15a27 27 0 0 1 17 48c-4 4-5 6-5 10H38c0-4-1-6-5-10A27 27 0 0 1 50 15Z" fill={G} />
      <path d="M50 15a27 27 0 0 0-17 48c3 3 5 5 5 10h5C38 55 34 34 50 15Z" fill={W} opacity="0.6" />
      <path d="M43 73l-5-26 7 5 5-6 5 6 7-5-5 26" fill="none" stroke={O} strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M38 75h24v6H38ZM40 83h20v5H40Z" fill={W} />
      <path d="M44 90h12a6 5 0 0 1-12 0Z" fill={T} />
    </>
  ),
  phone: (
    <>
      <path d="M19 36c-3-12 5-23 15-25 4-1 6 1 8 5l5 12c2 4 0 7-3 9l-6 5c4 9 10 15 19 19l5-6c3-3 6-4 9-2l12 6c4 2 5 5 4 9-3 10-14 17-26 13C41 74 26 56 19 36Z" fill={W} />
      <path d="M34 11c4-1 6 1 8 5l5 12c2 4 0 7-3 9l-3 2.5L29 14c1-2 3-3 5-3ZM71 58l12 6c4 2 5 5 4 9-1 3-2 5-4 7L60 62c4-5 8-6 11-4Z" fill={G} />
      <path d="M56 28c7 1 13 7 14 14M58 14c14 1 25 12 26 26" fill="none" stroke={T} strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  tablet: (
    <>
      <g transform="rotate(-9 50 50)">
        <rect x="24" y="5" width="52" height="90" rx="10" fill={W} />
        <rect x="29.5" y="14" width="41" height="68" rx="4" fill={D} />
        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <rect key={i} x={33 + (i % 3) * 12} y={20 + Math.floor(i / 3) * 14} width="9.5" height="9.5" rx="3" fill={[R, G, T, LEAF, W, O, T, R, G][i]} />
        ))}
        <rect x="33" y="66" width="33.5" height="10" rx="4" fill={T} opacity="0.5" />
        <circle cx="50" cy="88.5" r="3.6" fill={T} />
      </g>
    </>
  ),
  letter: (
    <>
      <g transform="rotate(-6 50 50)">
        <rect x="8" y="22" width="84" height="58" rx="6" fill={W} />
        <path d="M11 77l28-27M89 77L61 50" stroke={T} strokeWidth="3.5" />
        <path d="M9 26c0-2 2-4 5-4h72c3 0 5 2 5 4L55 54c-3 3-7 3-10 0Z" fill={T} />
        <circle cx="50" cy="55" r="10" fill={R} />
        <path d={STAR} transform="translate(50 55) scale(0.6)" fill={W} />
      </g>
    </>
  ),
  laptop: (
    <>
      <rect x="17" y="17" width="66" height="48" rx="6" fill={W} />
      <rect x="22" y="22" width="56" height="38" rx="2" fill={D} />
      <circle cx="50" cy="41" r="14" fill="none" stroke={T} strokeWidth="3" />
      <path d="M36 41h28M50 27c-8 8-8 20 0 28M50 27c8 8 8 20 0 28" fill="none" stroke={T} strokeWidth="2.6" />
      <path d="M60 46l16 6-7 3-3 7Z" fill={G} stroke={G} strokeWidth="2" strokeLinejoin="round" />
      <path d="M6 68h88l-7 13H13Z" fill={W} />
      <path d="M41 68h18l-2 5H43Z" fill={T} />
    </>
  ),
  coins: (
    <>
      <circle cx="64" cy="41" r="27" fill={O} />
      <circle cx="64" cy="38" r="27" fill={G} />
      <circle cx="64" cy="38" r="19" fill="none" stroke={O} strokeWidth="3" />
      <circle cx="35" cy="63" r="27" fill={O} />
      <circle cx="35" cy="60" r="27" fill={G} />
      <circle cx="35" cy="60" r="19" fill="none" stroke={O} strokeWidth="3" />
      <path d={STAR} transform="translate(35 60) scale(1.25)" fill={W} />
      <path d="M15 51a22 22 0 0 1 14-12" fill="none" stroke={W} strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  flask: (
    <>
      <path d="M41 8h18v28l23 40c4 8-1 16-9 16H27c-8 0-13-8-9-16l23-40Z" fill={W} opacity="0.5" />
      <path d="M31 57h38l12 20c3 6 0 12-7 12H26c-7 0-10-6-7-12Z" fill={LEAF} />
      <path d="M31 57c8-5 14 5 24 0 6-3 10-1 14 0l3 6H28Z" fill="#b8ffd2" />
      <path d="M41 8h18v28l23 40c4 8-1 16-9 16H27c-8 0-13-8-9-16l23-40Z" fill="none" stroke={W} strokeWidth="4.5" strokeLinejoin="round" />
      <path d="M36 5h28v7H36Z" fill={G} />
      <circle cx="41" cy="74" r="5" fill={W} opacity="0.8" />
      <circle cx="58" cy="80" r="3.6" fill={W} opacity="0.8" />
      <circle cx="54" cy="68" r="2.6" fill={W} opacity="0.8" />
    </>
  ),
  book: (
    <>
      <path d="M5 26h90v58c-18-4-34-4-45 5-11-9-27-9-45-5Z" fill={O} />
      <path d="M50 27C39 16 24 15 10 19v58c14-4 29-3 40 8Z" fill={W} />
      <path d="M50 27c11-11 26-12 40-8v58c-14-4-29-3-40 8Z" fill={T} />
      <path d="M19 31c8-1 15 0 22 4M19 43c8-1 15 0 22 4M19 55c8-1 15 0 22 4M81 31c-8-1-15 0-22 4M81 43c-8-1-15 0-22 4" fill="none" stroke={D} strokeWidth="3" strokeLinecap="round" opacity="0.55" />
      <path d="M70 17c4-.5 8 0 12 1v36l-6-6-6 5Z" fill={R} />
    </>
  ),
  peak: (
    <>
      <circle cx="82" cy="24" r="10" fill={G} />
      <path d="M42 24V4" stroke={W} strokeWidth="3.5" strokeLinecap="round" />
      <path d="M43 5l19 6-19 7Z" fill={R} />
      <path d="M2 88l40-66 19 30 9-13 28 49Z" fill={T} />
      <path d="M42 22l19 30-6 36H2Z" fill={W} opacity="0.35" />
      <path d="M42 22l15 24-7 7-7-8-9 10-8-7ZM70 39l9 16-6 5-7-9-3-1Z" fill={W} />
    </>
  ),
  pyramid: (
    <>
      <circle cx="80" cy="22" r="11" fill={W} />
      <path d="M58 82l20-30 20 30Z" fill={O} />
      <path d="M4 82l42-62 42 62Z" fill={G} />
      <path d="M46 20l42 62H56Z" fill={O} />
      <path d="M22 56h16M14 68h28M31 44h9" stroke={W} strokeWidth="3" strokeLinecap="round" opacity="0.6" />
      <path d="M2 84h96" stroke={T} strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  temple: (
    <>
      <path d="M6 36L50 9l44 27Z" fill={W} />
      <path d="M22 33L50 16l28 17Z" fill={G} />
      <path d="M8 36h84v7H8Z" fill={T} />
      {[15, 34, 53, 72].map((x) => (
        <g key={x}>
          <path d={`M${x} 46h13v31H${x}Z`} fill={W} />
          <path d={`M${x + 8} 46h5v31h-5Z`} fill={T} />
        </g>
      ))}
      <path d="M9 77h82v6H9ZM3 84h94v7H3Z" fill={W} />
    </>
  ),
  tower: (
    <>
      <path d="M8 90V60h16v30ZM76 90V52h16v38Z" fill={T} opacity="0.7" />
      <path d="M50 2v14" stroke={G} strokeWidth="4" strokeLinecap="round" />
      <path d="M43 16h14v10H43ZM37 26h26v16H37ZM29 42h42v48H29Z" fill={W} />
      <path d="M50 16h7v10h6v16h8v48H50Z" fill={T} />
      <path d="M36 50v34M44 34v50M56 34v50M64 50v34" stroke={O} strokeWidth="4" strokeDasharray="5 5" />
      <path d="M2 91h96" stroke={T} strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  eiffel: (
    <>
      <path d="M50 2v10" stroke={W} strokeWidth="4" strokeLinecap="round" />
      <path d="M46 11h8l4 34 20 45H64C60 74 56 68 50 68S40 74 36 90H22l20-45Z" fill={G} />
      <path d="M50 11h4l4 34 20 45H64C60 74 56 68 50 68Z" fill={O} />
      <path d="M37 45h26v6H37ZM30 62h40v6H30Z" fill={W} />
      <path d="M46 22l7 10M54 22l-8 11M45 34l11 10M56 34L44 44" stroke={W} strokeWidth="2.2" opacity="0.7" />
      <path d="M8 91h84" stroke={T} strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  torch: (
    <>
      <circle cx="50" cy="30" r="27" fill={G} opacity="0.25" />
      <path d="M50 2c4 12 18 17 18 33 0 9-8 15-18 15s-18-6-18-15c0-9 6-12 8-19 3 4 4 5 5 7 3-7 4-13 5-21Z" fill={O} />
      <path d="M50 24c3 5 9 8 9 15 0 6-4 10-9 10s-9-4-9-10c0-6 5-8 9-15Z" fill="#fff2b0" />
      <path d="M29 48h42l-5 11H34Z" fill={W} />
      <path d="M39 59h22l-7 37h-8Z" fill={LEAF} />
      <path d="M50 59h11l-7 37h-4Z" fill={T} />
      <path d="M36 66h28v5H36Z" fill={G} />
    </>
  ),
  castle: (
    <>
      <path d="M12 90V46h16v44ZM72 90V46h16v44Z" fill={T} />
      <path d="M28 90V58h44v32Z" fill={W} />
      <path d="M41 90V34h18v56Z" fill={W} />
      <path d="M8 46l12-24 12 24ZM68 46l12-24 12 24ZM37 34L50 8l13 26Z" fill={R} />
      <path d="M50 9V1l10 3.5L50 8" fill={G} />
      <path d="M43 90V76a7 7 0 0 1 14 0v14Z" fill={D} />
      <path d="M46.5 46a3.5 3.5 0 0 1 7 0v7h-7ZM17 56h6v9h-6ZM77 56h6v9h-6ZM33 68h5v8h-5ZM62 68h5v8h-5Z" fill={G} />
    </>
  ),
  wall: (
    <>
      <path d="M4 34h13V24h14v10h12V24h14v10h12V24h14v10h13v54H4Z" fill={W} />
      <path d="M4 47h92M4 61h92M4 75h92M22 35v12M50 35v12M78 35v12M36 48v13M64 48v13M22 62v13M50 62v13M78 62v13M36 76v12M64 76v12" stroke={D} strokeWidth="3" opacity="0.55" />
      <path d="M2 90h96" stroke={T} strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  church: (
    <>
      <path d="M50 3v20M43 10h14" stroke={G} strokeWidth="4.5" strokeLinecap="round" />
      <path d="M50 20l14 20v50H36V40Z" fill={W} />
      <path d="M50 20l14 20v50H50Z" fill={T} />
      <path d="M14 90V62l22-12v40ZM86 90V62L64 50v40Z" fill={W} opacity="0.85" />
      <path d="M43 90V75a7 7 0 0 1 14 0v15Z" fill={D} />
      <circle cx="50" cy="51" r="6.5" fill={R} stroke={G} strokeWidth="3" />
      <path d="M22 72a3 3 0 0 1 6 0v9h-6ZM72 72a3 3 0 0 1 6 0v9h-6Z" fill={G} />
      <path d="M4 91h92" stroke={T} strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  dove: (
    <>
      <path d="M8 58c14 6 24 1 30-9 5-17 19-29 40-33-7 8-9 15-8 21 9-1 16 2 21 8l-13 5c0 22-16 36-37 36C24 86 13 76 8 58Z" fill={W} />
      <path d="M38 49c5-17 19-29 40-33-9 10-10 20-5 31-8 14-20 18-35 2Z" fill={T} />
      <circle cx="77" cy="42" r="2.6" fill={D} />
      <path d="M91 45c4 3 6 8 5 14" fill="none" stroke={LEAF} strokeWidth="3.5" strokeLinecap="round" />
      <path d="M95 52c-6-2-9 1-9 6 6 2 9-1 9-6ZM97 58c3 4 2 9-2 11-3-4-2-9 2-11Z" fill={LEAF} />
    </>
  ),
  scroll: (
    <>
      <path d="M28 10h48a10 10 0 0 1 10 10v10H70v48a12 12 0 0 1-12 12H26V20a10 10 0 0 0 2-10Z" fill={W} />
      <path d="M70 30V20a8 8 0 0 1 16 0v10Z" fill={T} />
      <path d="M10 78h48a12 12 0 0 0 12 12H22a12 12 0 0 1-12-12Z" fill={T} />
      <path d="M36 28h25M36 40h25M36 52h25M36 64h13" stroke={D} strokeWidth="4" strokeLinecap="round" opacity="0.5" />
      <path d="M57 74l-5 16 9-4 9 4-5-16Z" fill={O} />
      <circle cx="61" cy="70" r="10.5" fill={R} />
      <path d={STAR} transform="translate(61 70) scale(0.62)" fill={W} />
    </>
  ),
  flag: (
    <>
      <path d="M22 5v87" stroke={W} strokeWidth="6" strokeLinecap="round" />
      <circle cx="22" cy="6" r="5.5" fill={G} />
      <path d="M26 13c20-10 34 10 64 0v45c-30 10-44-10-64 0Z" fill={R} />
      <path d="M26 13c20-10 34 10 64 0v14c-30 10-44-10-64 0Z" fill={W} opacity="0.28" />
      <path d={STAR} transform="translate(57 38) scale(1.2)" fill={W} />
      <path d="M8 92h30" stroke={T} strokeWidth="6" strokeLinecap="round" />
    </>
  ),
  globe: (
    <>
      <circle cx="50" cy="50" r="40" fill="#55baff" />
      <path d="M24 26c8-8 20-12 28-8 2 8-6 10-8 16s4 8 0 14-14 2-16-6-10-8-4-16ZM62 36c8-6 18-2 24 6 4 10 0 20-6 26-8 2-8-8-14-12s-12-14-4-20ZM42 62c8-2 14 4 14 12s-6 12-12 12-8-6-8-12 0-10 6-12Z" fill={LEAF} />
      <path d="M50 10a40 40 0 0 1 0 80 48 48 0 0 0 0-80Z" fill={D} opacity="0.25" />
      <path d="M20 34a34 34 0 0 1 18-17" fill="none" stroke={W} strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  compass: (
    <>
      <circle cx="50" cy="53" r="40" fill={O} />
      <circle cx="50" cy="50" r="40" fill={G} />
      <circle cx="50" cy="50" r="31" fill={W} />
      <path d="M50 22v6M50 72v6M22 50h6M72 50h6" stroke={D} strokeWidth="4" strokeLinecap="round" />
      <g transform="rotate(32 50 50)">
        <path d="M50 24l8 26H42Z" fill={R} />
        <path d="M50 76l8-26H42Z" fill="#5aa8ff" />
      </g>
      <circle cx="50" cy="50" r="4.6" fill={G} />
    </>
  ),
  virus: (
    <>
      {Array.from({ length: 10 }, (_, i) => (
        <g key={i} transform={`rotate(${i * 36} 50 50)`}>
          <path d="M50 26V11" stroke={W} strokeWidth="4.5" />
          <circle cx="50" cy="9" r="5.5" fill={G} />
        </g>
      ))}
      <circle cx="50" cy="50" r="27" fill={R} />
      <path d="M27 40a25 25 0 0 1 22-15" fill="none" stroke={W} strokeWidth="5" strokeLinecap="round" opacity="0.7" />
      <circle cx="42" cy="50" r="5.5" fill={D} opacity="0.55" />
      <circle cx="58" cy="42" r="4" fill={D} opacity="0.55" />
      <circle cx="57" cy="60" r="6.5" fill={D} opacity="0.55" />
    </>
  ),
  volcano: (
    <>
      <path d="M28 25a10 10 0 0 1 8-13 13 13 0 0 1 24-3 11 11 0 0 1 15 12 9 9 0 0 1-9 11H37a9 9 0 0 1-9-7Z" fill={T} />
      <path d="M42 40c0-10 2-15 8-22 6 7 8 12 8 22Z" fill={G} />
      <path d="M4 90l30-50h32l30 50Z" fill={W} />
      <path d="M50 40h16l30 50H56Z" fill={T} />
      <path d="M34 40h32l7 12-7 15-7-11-6 24-8-22-7 11-9-15Z" fill={R} />
      <path d="M38 40h24l4 7-6 7-6-7-6 13-6-12-5 3-3-5Z" fill={G} />
    </>
  ),
  quake: (
    <>
      <path d="M8 20h84v60H8Z" fill={W} />
      <path d="M8 35h84M8 50h84M8 65h84M24 20v60M40 20v60M56 20v60M72 20v60" stroke={T} strokeWidth="1.8" opacity="0.8" />
      <path d="M8 50h15l5-10 6 24 7-40 9 56 8-46 6 30 5-14h23" fill="none" stroke={R} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M4 14h9v72H4ZM87 14h9v72h-9Z" fill={G} />
    </>
  ),
  flame: (
    <>
      <circle cx="50" cy="56" r="42" fill={G} opacity="0.2" />
      <path d="M52 4c4 18 28 28 28 54 0 20-14 34-30 34S20 78 20 60c0-15 8-22 12-32 6 6 8 10 9 14 7-11 10-22 11-38Z" fill={O} />
      <path d="M51 34c4 12 18 18 18 34 0 14-8 22-19 22s-19-8-19-21c0-10 6-14 9-21 4 4 5 6 6 8 3-7 4-13 5-22Z" fill={G} />
      <path d="M50 60c3 7 9 9 9 18 0 7-4 12-9 12s-9-5-9-12c0-8 6-11 9-18Z" fill={W} />
    </>
  ),
  palette: (
    <>
      <path d="M50 12c25 0 43 14 43 34 0 14-10 19-20 19-8 0-12 1-12 7 0 5 4 7 4 12 0 5-5 7-13 7C26 91 7 75 7 51 7 29 25 12 50 12Z" fill={W} />
      <circle cx="31" cy="40" r="8" fill={R} />
      <circle cx="51" cy="28" r="8" fill={G} />
      <circle cx="72" cy="37" r="8" fill="#5aa8ff" />
      <circle cx="26" cy="61" r="8" fill={LEAF} />
      <path d="M93 3c4 3 4 6 2 9L66 53l-7-6L87 5c2-2 4-3 6-2Z" fill={O} />
      <path d="M59 47l7 6c-1 9-7 14-17 14 5-4 4-13 10-20Z" fill={D} />
    </>
  ),
  owl: (
    <>
      <path d="M20 10c8 1 14 4 18 8h24c4-4 10-7 18-8 1 9 0 16-3 22 4 8 6 16 6 24 0 22-13 34-33 34S17 78 17 56c0-8 2-16 6-24-3-6-4-13-3-22Z" fill={W} />
      <path d="M50 52c13 0 20 8 20 19S62 90 50 90s-20-8-20-19 7-19 20-19Z" fill={T} />
      <path d="M41 64l4.5 4 4.5-4 4.5 4 4.5-4M41 74l4.5 4 4.5-4 4.5 4 4.5-4" fill="none" stroke={W} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="35" cy="37" r="14" fill={G} />
      <circle cx="65" cy="37" r="14" fill={G} />
      <circle cx="35" cy="37" r="7" fill={D} />
      <circle cx="65" cy="37" r="7" fill={D} />
      <circle cx="37.5" cy="34.5" r="2.5" fill={W} />
      <circle cx="67.5" cy="34.5" r="2.5" fill={W} />
      <path d="M44 45h12l-6 10Z" fill={O} />
      <path d="M36 90v6M43 91v6M57 91v6M64 90v6" stroke={O} strokeWidth="4.5" strokeLinecap="round" />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type Picture = keyof typeof ART;

/** The colour of the card each picture stands on. */
const HUE: Record<Picture, HueId> = {
  crown: "violet", swords: "blue", ship: "ice", steamer: "ice", candle: "violet", rocket: "indigo", planet: "indigo", medal: "blue", music: "pink", film: "ember", bridge: "teal",
  train: "green", car: "teal", plane: "blue", balloon: "ice", bulb: "pink", phone: "teal", tablet: "orchid", letter: "ember", laptop: "blue", coins: "green", flask: "indigo", book: "teal", peak: "blue",
  pyramid: "ember", temple: "orange", tower: "violet", eiffel: "pink", torch: "blue", castle: "violet", wall: "orange", church: "blue", dove: "green", scroll: "teal", flag: "blue", globe: "violet",
  compass: "ruby", virus: "teal", volcano: "violet", quake: "orange", flame: "ruby", palette: "pink", owl: "indigo",
};
/** When both cards would get the same colour, the second takes this one. */
const OTHER: Partial<Record<HueId, HueId>> = { violet: "ember", blue: "pink", ice: "orchid", indigo: "ember", pink: "indigo", ember: "blue", teal: "ruby", green: "violet", orchid: "teal", orange: "blue", ruby: "teal" };

/** The first line that fits wins, so the sad and the special come before the general. */
const RULES: [RegExp, Picture][] = [
  [/assassinat|murder|massacre|executed|killed|stake|sentenced|\bdies\b|attack|Hitler|witch trials|Great Famine|Hindenburg|Chernobyl/, "candle"],
  [/Black Death|Plague|COVID/, "virus"],
  [/Vesuvius|Krakatoa|Helens|without a summer/, "volcano"],
  [/earthquake|tsunami/, "quake"],
  [/Great Fire|^Fire/, "flame"],
  [/Titanic/, "steamer"],
  [/Star Wars|Lumière|Mickey|television|YouTube/, "film"],
  [/Sputnik|Gagarin|Apollo|Shuttle|SpaceX|NASA|Hubble|Webb/, "rocket"],
  [/Uranus|Pluto|telescope|Sun-centred|black hole/, "planet"],
  [/Olympic|World Cup|four-minute|Usain|Nobel Prize/, "medal"],
  [/Mozart|Beethoven|ABBA|Beatles|Live Aid|Woodstock|Walkman/, "music"],
  [/Mandela is released|War ends|Peace of|abolishes|Wall falls|United Nations|League of Nations|Soviet Union dissolves/, "dove"],
  [/Hijra|pilgrimage|Marco Polo/, "compass"],
  [/Vasa sinks|Armada|Mayflower|First Fleet|Columbus|Magellan|Dias|Vasco|Zheng|Cook|Cortés|East India|Tea Party|Trafalgar|Lepanto|Actium|Balboa|Jamestown|Vikings|Suez Canal/, "ship"],
  [/Bridge/, "bridge"],
  [/railway|Underground|Channel Tunnel/, "train"],
  [/Ford/, "car"],
  [/Wright|Lindbergh|Battle of Britain/, "plane"],
  [/balloon/, "balloon"],
  [/steam engine|electromagnetic|light bulb|dynamite/, "bulb"],
  [/telephone|mobile phone/, "phone"],
  [/iPhone|iPad/, "tablet"],
  [/telegraph|stamp|email/, "letter"],
  [/Wikipedia|Facebook|Google|Twitter|Instagram|ChatGPT|website|Apple/, "laptop"],
  [/Bitcoin|Wall Street|Euro notes|Lehman|Purchase|Alaska/, "coins"],
  [/penicillin|vaccine|Insulin|X-rays|DNA|Genome|transplant|IVF|sheep|Higgs|periodic|relativity/, "flask"],
  [/Theses|Edict|Magna Carta|Tordesillas/, "scroll"],
  [/Everest|Alps|South Pole/, "peak"],
  [/Rosetta|Tutankhamun/, "pyramid"],
  [/Hadrian|Wall is built/, "wall"],
  [/Colosseum|Parthenon|Temple in Jerusalem/, "temple"],
  [/Eiffel/, "eiffel"],
  [/Statue of Liberty/, "torch"],
  [/Empire State|Great Exhibition/, "tower"],
  [/Disneyland/, "castle"],
  [/Schism|Sistine|Hagia Sophia/, "church"],
  [/Earth Day|climate/, "globe"],
  [/publish|Shakespeare|Domesday|Bible/, "book"],
  [/Battle|War\b|sack|siege|destroy|captur|D-Day|invades|Crusade|revolt|Revolt|falls to|armies|storming|Charge|Rubicon|retakes|Crisis|Revolution$|Gunpowder/, "swords"],
  [/king\b|[Qq]ueen|[Ee]mpress|tsar|crown|emperor|caliphate|dynasty|proclaimed ruler/, "crown"],
  [/Declaration|Constitution|Treaty|Bill of Rights|Supremacy|Union|unite|NATO|EU\b/, "scroll"],
];

export function pictureOf(text: string): Picture {
  return RULES.find(([rule]) => rule.test(text))?.[1] ?? "flag";
}

/** The colours of the two cards, never the same. */
export function huesOf(a: Picture, b: Picture): [HueId, HueId] {
  return [HUE[a], HUE[b] === HUE[a] ? (OTHER[HUE[a]] ?? "ember") : HUE[b]];
}

export function Drawing({ of, className }: { of: Picture; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden>
      {ART[of]}
    </svg>
  );
}
