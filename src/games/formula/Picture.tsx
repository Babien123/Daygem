import type { HueId } from "@/components/play/palette";
import { Drawing as Known, hueOf as knownHue, type Picture as KnownName } from "@/games/factorfiction/Picture";

/**
 * A picture for every number fact. It shows what is counted, never how many: the spider is only its web, the camel
 * only its desert, the violin a band where the strings are.
 */

const W = "#fff";
const G = "#ffd34e";
const O = "#ff9a2e";
const R = "#ff5470";
const P = "#ffa3c7";
const L = "#46dc8e";
const M = "#1fb873";
const B = "#b85c22";
const S = "#7fd0ff";
const N = "#3f63f0";
const T = "rgb(var(--c-t))";
const D = "var(--c-lo)";
const line = (d: string, stroke: string, strokeWidth: number, more?: { opacity?: number; strokeDasharray?: string }) => <path d={d} fill="none" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" {...more} />;

const guitar = (body: string, light: string) => (
  <g transform="rotate(32 50 50)">
    <path d="M45 2h10a4 4 0 0 1 4 4v9a4 4 0 0 1-4 4H45a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4Z" fill={O} />
    <path d="M45.500 16h9v40h-9Z" fill={B} />
    <path d="M50 44c14 0 18 8 14 16-2 5 0 7 4 12 7 10 0 24-18 24s-25-14-18-24c4-5 6-7 4-12-4-8 0-16 14-16Z" fill={body} />
    <path d="M50 44c14 0 18 8 14 16-2 5 0 7 4 12 7 10 0 24-18 24 10-8 12-18 8-26-3-7-2-10 0-14 2-6-2-10-8-12Z" fill={light} />
    <circle cx="50" cy="66" r="7.500" fill={D} />
    <path d="M42 82h16v5H42Z" fill={B} />
    <path d="M47.500 14h5v70h-5Z" fill={W} opacity="0.85" />
  </g>
);

const OWN = {
  /* ---- nature ---- */
  web: (
    <>
      <path d="M50 4v92M4 50h92M17 17l66 66M83 17L17 83" stroke={W} strokeWidth="3.600" strokeLinecap="round" />
      <path d="M50 14q-8 14-25 11 3 17-11 25 14 8 11 25 17-3 25 11 8-14 25-11-3-17 11-25-14-8-11-25-17 3-25-11Z" fill="none" stroke={T} strokeWidth="3.600" strokeLinejoin="round" />
      <path d="M50 29q-4 8-15 6 2 11-6 15 8 4 6 15 11-2 15 6 4-8 15-6-2-11 6-15-8-4-6-15-11 2-15-6Z" fill="none" stroke={W} strokeWidth="3.600" strokeLinejoin="round" />
      <circle cx="78" cy="30" r="5" fill={G} />
      <circle cx="26" cy="70" r="3.600" fill={G} />
    </>
  ),
  peek: (
    <>
      <path d="M18 74V46a32 34 0 0 1 64 0v28Z" fill={R} />
      <path d="M50 12a32 34 0 0 1 32 34v28H66c6-22 4-48-16-62Z" fill={P} opacity="0.5" />
      <circle cx="38" cy="46" r="9" fill={W} />
      <circle cx="62" cy="46" r="9" fill={W} />
      <circle cx="39" cy="47" r="4.600" fill={D} />
      <circle cx="61" cy="47" r="4.600" fill={D} />
      {line("M45 60q5 4 10 0", W, 3.4)}
      <path d="M0 72q8-8 16.700 0t16.700 0 16.700 0 16.700 0 16.700 0 16.500 0v24H0Z" fill={S} />
      <path d="M0 84q8-7 16.700 0t16.700 0 16.700 0 16.700 0 16.700 0 16.500 0v12H0Z" fill={W} />
    </>
  ),
  pig: (
    <>
      <path d="M14 14c14-2 22 4 26 14L22 44C12 38 10 26 14 14ZM86 14c-14-2-22 4-26 14l18 16c10-6 12-18 8-30Z" fill={R} />
      <circle cx="50" cy="55" r="37" fill={P} />
      <ellipse cx="50" cy="64" rx="18" ry="13" fill={R} />
      <ellipse cx="43" cy="64" rx="3.600" ry="5.500" fill={D} />
      <ellipse cx="57" cy="64" rx="3.600" ry="5.500" fill={D} />
      <circle cx="33" cy="46" r="4.600" fill={D} />
      <circle cx="67" cy="46" r="4.600" fill={D} />
      <circle cx="34.500" cy="44.500" r="1.600" fill={W} />
      <circle cx="68.500" cy="44.500" r="1.600" fill={W} />
      {line("M42 84q8 5 16 0", D, 3)}
    </>
  ),
  dna: (
    <>
      <path d="M33 14h34M30 26h40M33 38h34M33 62h34M30 74h40M33 86h34" stroke={T} strokeWidth="5" strokeLinecap="round" />
      {line("M26 4c0 24 48 28 48 48S26 76 26 98", W, 8)}
      {line("M74 4c0 24-48 28-48 48s48 24 48 46", G, 8)}
    </>
  ),
  /* ---- sport ---- */
  football: (
    <>
      <circle cx="50" cy="50" r="42" fill={W} />
      <path d="M50 32l17 12.500-6.500 20h-21L33 44.500Z" fill={N} />
      <path d="M50 32V14M67 44.500L84 38M60.500 64.500L71 79M39.500 64.500L29 79M33 44.500L16 38" stroke={N} strokeWidth="4" strokeLinecap="round" />
      <path d="M37 10a42 42 0 0 1 26 0L50 19ZM88 32a42 42 0 0 1 4 24l-10-12ZM77 82a42 42 0 0 1-20 9l8-14ZM43 91a42 42 0 0 1-20-9l12-5ZM8 56a42 42 0 0 1 4-24l6 12Z" fill={N} />
    </>
  ),
  basketball: (
    <>
      <circle cx="50" cy="50" r="42" fill={O} />
      <path d="M50 8a42 42 0 0 1 0 84c14-8 24-24 24-42S64 16 50 8Z" fill={R} opacity="0.35" />
      {line("M50 8v84M8 50h84M20 21c16 16 16 42 0 58M80 21c-16 16-16 42 0 58", B, 4.4)}
      {line("M22 36a30 30 0 0 1 10-12", W, 5, { opacity: 0.65 })}
    </>
  ),
  volleyball: (
    <>
      <circle cx="50" cy="50" r="42" fill={W} />
      <path d="M50 50C34 40 30 24 36 10a42 42 0 0 1 26 0C56 22 52 36 50 50Z" fill={G} />
      <path d="M50 50c17-8 32-4 41 8a42 42 0 0 1-15 24C70 68 62 58 50 50Z" fill={S} />
      <path d="M50 50C49 69 37 80 22 81A42 42 0 0 1 8 55c14 2 29 0 42-5Z" fill={G} />
      {line("M50 50C34 40 30 24 36 10M50 50c2-14 6-28 12-40M50 50c17-8 32-4 41 8M50 50c12 8 20 18 26 32M50 50C49 69 37 80 22 81M50 50C37 55 22 57 8 55", N, 3)}
    </>
  ),
  rugby: (
    <g transform="rotate(-36 50 50)">
      <path d="M2 50c14-28 32-32 48-32s34 4 48 32C84 78 66 82 50 82S16 78 2 50Z" fill={B} />
      <path d="M2 50c14-28 32-32 48-32s34 4 48 32c-26-10-70-10-96 0Z" fill={O} />
      <path d="M22 25c-5 14-5 36 0 50l-8-6C10 62 10 38 14 31ZM78 25c5 14 5 36 0 50l8-6c4-7 4-31 0-38Z" fill={W} />
      {line("M34 50h32M40 43v14M50 43v14M60 43v14", W, 4)}
    </g>
  ),
  hockey: (
    <>
      {line("M78 6L50 70H22", O, 11)}
      {line("M78 6L64 38", W, 5)}
      {line("M46 70H22", W, 5)}
      <path d="M48 84c0-5 8-8 20-8s20 3 20 8v5c0 5-8 8-20 8s-20-3-20-8Z" fill={N} />
      <ellipse cx="68" cy="84" rx="20" ry="7.500" fill={S} />
    </>
  ),
  golf: (
    <>
      <path d="M2 88q48-26 96 0-10 9-48 9T2 88Z" fill={L} />
      <ellipse cx="54" cy="82" rx="12" ry="4" fill={M} />
      {line("M54 82V8", W, 5.5)}
      <path d="M54 7l36 13-36 14Z" fill={R} />
      <circle cx="26" cy="80" r="9" fill={W} />
      <path d="M26 71a9 9 0 0 1 0 18 13 13 0 0 0 0-18Z" fill={T} />
    </>
  ),
  baseball: (
    <>
      <circle cx="50" cy="50" r="42" fill={W} />
      <path d="M50 8a42 42 0 0 1 0 84c14-10 22-24 22-42S64 18 50 8Z" fill={T} opacity="0.5" />
      {line("M20 21c18 17 18 41 0 58M80 21C62 38 62 62 80 79", R, 4)}
      {line("M24 32l8-4M29 44l9-1M29 56l9 1M24 68l8 4M76 32l-8-4M71 44l-9-1M71 56l-9 1M76 68l-8 4", R, 4)}
    </>
  ),
  cricket: (
    <>
      <g transform="rotate(38 50 50)">
        <path d="M46 0h8v30h-8Z" fill={R} />
        <path d="M37 28h26a4 4 0 0 1 4 4v56c0 8-8 11-17 11s-17-3-17-11V32a4 4 0 0 1 4-4Z" fill={G} />
        <path d="M50 28h13a4 4 0 0 1 4 4v56c0 8-8 11-17 11Z" fill={O} />
      </g>
      <circle cx="78" cy="76" r="15" fill={R} />
      {line("M67 68c8 4 14 10 18 19", W, 3.4, { strokeDasharray: "4 4" })}
    </>
  ),
  snooker: (
    <>
      {line("M4 96L58 42", O, 7)}
      {line("M46 54l13-13", W, 7)}
      <circle cx="70" cy="30" r="17" fill={W} />
      <circle cx="78" cy="70" r="17" fill={R} />
      <circle cx="42" cy="78" r="17" fill={G} />
      <path d="M62 24a9 9 0 0 1 6-5M70 64a9 9 0 0 1 6-5M34 72a9 9 0 0 1 6-5" stroke={W} strokeWidth="4" strokeLinecap="round" fill="none" />
    </>
  ),
  bowling: (
    <>
      <circle cx="50" cy="50" r="42" fill={N} />
      <path d="M50 8a42 42 0 0 1 0 84c14-10 22-24 22-42S64 18 50 8Z" fill={D} opacity="0.35" />
      <ellipse cx="42" cy="28" rx="5.500" ry="6.500" fill={W} />
      <ellipse cx="58" cy="26" rx="5.500" ry="6.500" fill={W} />
      <ellipse cx="52" cy="43" rx="6.500" ry="7.500" fill={W} />
      {line("M18 46a32 32 0 0 1 8-18", S, 6)}
    </>
  ),
  target: (
    <>
      <circle cx="46" cy="54" r="42" fill={R} />
      <circle cx="46" cy="54" r="32" fill={W} />
      <circle cx="46" cy="54" r="22" fill={R} />
      <circle cx="46" cy="54" r="11" fill={W} />
      <circle cx="46" cy="54" r="5" fill={G} />
      {line("M46 54L82 18", N, 5)}
      <path d="M78 22L80 6 92-4l2 12 12 2-10 12Z" fill={G} transform="translate(-6 2)" />
    </>
  ),
  tennis: (
    <>
      <g transform="rotate(38 50 50)">
        <path d="M46 58h8v36a4 4 0 0 1-8 0Z" fill={B} />
        <path d="M40 50h20l-6 14h-8Z" fill={R} />
        <ellipse cx="50" cy="28" rx="23" ry="28" fill={T} opacity="0.35" />
        <path d="M36 12v34M45 4v48M55 4v48M64 12v34M30 18h40M28 28h44M30 38h40" stroke={W} strokeWidth="2.400" opacity="0.9" />
        <ellipse cx="50" cy="28" rx="23" ry="28" fill="none" stroke={R} strokeWidth="7" />
      </g>
      <circle cx="26" cy="26" r="15" fill={G} />
      {line("M15 18c8 2 13 9 12 21", W, 3.4)}
    </>
  ),
  helmet: (
    <>
      <path d="M8 56C4 26 26 8 50 8s42 16 42 42c0 8-4 12-10 12H62l-6 22H26C16 80 10 70 8 56Z" fill={R} />
      <path d="M50 8c24 0 42 16 42 42 0 8-4 12-10 12H70C78 40 70 18 50 8Z" fill={D} opacity="0.25" />
      <path d="M40 8h14c8 12 12 28 12 48h-8C58 36 52 20 40 8Z" fill={W} />
      <circle cx="40" cy="62" r="7" fill={W} />
      {line("M62 66h30M60 80h30l4-18M76 64v16", W, 6)}
    </>
  ),
  /* ---- games ---- */
  pawn: (
    <>
      <path d="M34 42h32v8H34Z" fill={T} />
      <path d="M40 48h20c0 14 4 22 12 30H28c8-8 12-16 12-30Z" fill={W} />
      <path d="M50 48h10c0 14 4 22 12 30H54c2-10 0-20-4-30Z" fill={T} />
      <circle cx="50" cy="26" r="19" fill={W} />
      <path d="M50 7a19 19 0 0 1 0 38 27 27 0 0 0 0-38Z" fill={T} />
      <path d="M22 76h56a5 5 0 0 1 5 5v9a5 5 0 0 1-5 5H22a5 5 0 0 1-5-5v-9a5 5 0 0 1 5-5Z" fill={G} />
    </>
  ),
  cards: (
    <>
      <g transform="rotate(-14 40 60)">
        <rect x="12" y="14" width="46" height="66" rx="7" fill={T} />
        <path d="M35 34l11 13-11 13-11-13Z" fill={N} />
      </g>
      <g transform="rotate(10 60 60)">
        <rect x="42" y="16" width="48" height="70" rx="7" fill={W} />
        <path d="M66 70C52 58 50 52 50 46a8.500 8.500 0 0 1 16-4 8.500 8.500 0 0 1 16 4c0 6-2 12-16 24Z" fill={R} />
      </g>
    </>
  ),
  die: (
    <>
      <g transform="rotate(-10 50 50)">
        <rect x="14" y="19" width="72" height="72" rx="16" fill={T} />
        <rect x="14" y="12" width="72" height="72" rx="16" fill={W} />
        <path d="M33 23a7.500 7.500 0 1 0 .1 0ZM67 23a7.500 7.500 0 1 0 .1 0ZM50 40.500a7.500 7.500 0 1 0 .1 0ZM33 58a7.500 7.500 0 1 0 .1 0ZM67 58a7.500 7.500 0 1 0 .1 0Z" fill={R} />
      </g>
    </>
  ),
  domino: (
    <g transform="rotate(24 50 50)">
      <rect x="27" y="7" width="46" height="90" rx="10" fill={T} />
      <rect x="27" y="2" width="46" height="90" rx="10" fill={W} />
      <path d="M35 47h30" stroke={G} strokeWidth="4.500" strokeLinecap="round" />
      <path d="M38 14a5 5 0 1 0 .1 0ZM62 28a5 5 0 1 0 .1 0ZM50 21a5 5 0 1 0 .1 0ZM38 60a5 5 0 1 0 .1 0ZM62 74a5 5 0 1 0 .1 0Z" fill={N} />
    </g>
  ),
  house: (
    <>
      <path d="M18 46h64v44H18Z" fill={L} />
      <path d="M50 46h32v44H50Z" fill={M} />
      <path d="M50 8L94 50H6Z" fill={R} stroke={R} strokeWidth="6" strokeLinejoin="round" />
      <path d="M42 62h16v28H42Z" fill={W} />
      <path d="M70 12h10v16H70Z" fill={W} />
    </>
  ),
  noughts: (
    <>
      <circle cx="33" cy="38" r="22" fill="none" stroke={G} strokeWidth="12" />
      {line("M54 52l34 34M88 52L54 86", W, 13)}
    </>
  ),
  tarot: (
    <g transform="rotate(-7 50 50)">
      <rect x="20" y="4" width="60" height="92" rx="10" fill={G} />
      <rect x="26" y="10" width="48" height="80" rx="6" fill={N} />
      <path d="M56 26a20 20 0 1 0 8 32 17 17 0 0 1-8-32Z" fill={W} />
      <path d="M62 34l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" fill={G} />
      <path d="M36 74h28" stroke={G} strokeWidth="4.500" strokeLinecap="round" />
    </g>
  ),
  /* ---- music and stories ---- */
  piano: (
    <>
      <path d="M8 18h84a5 5 0 0 1 5 5v60H3V23a5 5 0 0 1 5-5Z" fill={O} />
      <path d="M8 34h84v49H8Z" fill={W} />
      <path d="M22 34v49M36 34v49M50 34v49M64 34v49M78 34v49" stroke={T} strokeWidth="3" />
      <path d="M17 34h10v28H17ZM31 34h10v28H31ZM59 34h10v28H59ZM73 34h10v28H73Z" fill={N} />
      <path d="M8 24h84" stroke={G} strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  violin: (
    <g transform="rotate(32 50 50)">
      <path d="M46 2h8v44h-8Z" fill={B} />
      <circle cx="50" cy="4" r="6" fill={B} />
      <path d="M50 40c12 0 17 6 16 13-1 5-6 5-6 10s7 6 8 14c2 12-7 20-18 20s-20-8-18-20c1-8 8-9 8-14s-5-5-6-10c-1-7 4-13 16-13Z" fill={O} />
      <path d="M50 40c12 0 17 6 16 13-1 5-6 5-6 10s7 6 8 14c2 12-7 20-18 20 8-8 10-16 8-22s-4-8-2-14c1-8 0-16-6-21Z" fill={B} opacity="0.55" />
      <path d="M46.500 8h7v62h-7Z" fill={W} opacity="0.9" />
      <path d="M41 68h18v6H41Z" fill={G} />
      <path d="M45 78h10l-2 14h-6Z" fill={B} />
    </g>
  ),
  guitar: guitar(G, O),
  ukulele: guitar(P, R),
  lamp: (
    <>
      <path d="M22 60C12 58 8 50 2 48c2 14 12 28 28 32ZM70 58c4-10 18-14 26-6-2 12-14 20-30 18" fill="none" stroke={G} strokeWidth="7" strokeLinejoin="round" />
      <path d="M20 58h56c0 16-12 26-28 26S20 74 20 58Z" fill={G} />
      <path d="M48 58h28c0 16-12 26-28 26 6-8 8-16 0-26Z" fill={O} />
      <path d="M34 58c2-10 8-14 14-14s12 4 14 14Z" fill={O} />
      <circle cx="48" cy="40" r="5" fill={R} />
      <path d="M34 84h28l5 9H29Z" fill={G} />
      {line("M10 42c-6-10 8-14 2-24s8-10 4-16", W, 6, { opacity: 0.9 })}
      <path d="M82 14l2.600 6.500 6.500 2.600-6.500 2.600L82 32l-2.600-6.300-6.500-2.600 6.500-2.600Z" fill={W} />
    </>
  ),
  lyre: (
    <>
      <path d="M36 26v44M45 26v46M55 26v46M64 26v44" stroke={W} strokeWidth="3.400" strokeLinecap="round" />
      {line("M20 8c-12 22 2 34 2 50 0 18 12 28 28 28s28-10 28-28c0-16 14-28 2-50", G, 9)}
      {line("M22 26h56", O, 8)}
      <path d="M32 78h36l6 16H26Z" fill={O} />
    </>
  ),
  /* ---- time, shapes, measures ---- */
  calendar: (
    <>
      <path d="M12 16h76a7 7 0 0 1 7 7v62a7 7 0 0 1-7 7H12a7 7 0 0 1-7-7V23a7 7 0 0 1 7-7Z" fill={W} />
      <path d="M12 16h76a7 7 0 0 1 7 7v16H5V23a7 7 0 0 1 7-7Z" fill={R} />
      {line("M28 8v16M72 8v16", G, 8)}
      <path d="M18 50h14v12H18ZM43 50h14v12H43ZM18 70h14v12H18ZM43 70h14v12H43ZM68 70h14v12H68Z" fill={T} />
      <path d="M68 50h14v12H68Z" fill={O} />
    </>
  ),
  geometry: (
    <>
      <path d="M8 90V26l64 64Z" fill={G} stroke={G} strokeWidth="6" strokeLinejoin="round" />
      <path d="M22 76V58l18 18Z" fill={D} stroke={D} strokeWidth="4" strokeLinejoin="round" />
      {line("M66 16L48 62M66 16l22 46", W, 7)}
      <circle cx="66" cy="14" r="8" fill={R} />
      {line("M54 44a28 28 0 0 0 26 0", S, 5)}
    </>
  ),
  camera: (
    <>
      <path d="M34 14h32l6 12H28Z" fill={T} />
      <path d="M14 26h72a8 8 0 0 1 8 8v44a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8V34a8 8 0 0 1 8-8Z" fill={W} />
      <path d="M6 42h88v12H6Z" fill={R} />
      <circle cx="50" cy="56" r="24" fill={G} />
      <circle cx="50" cy="56" r="17" fill={N} />
      <circle cx="50" cy="56" r="8" fill={S} />
      <circle cx="56" cy="49" r="4" fill={W} />
      <circle cx="82" cy="34" r="3.500" fill={O} />
    </>
  ),
  ruler: (
    <g transform="rotate(-32 50 50)">
      <rect x="-6" y="36" width="112" height="32" rx="6" fill={O} />
      <rect x="-6" y="32" width="112" height="32" rx="6" fill={G} />
      <path d="M4 32v14M16 32v8M28 32v14M40 32v8M52 32v14M64 32v8M76 32v14M88 32v8" stroke={B} strokeWidth="4" strokeLinecap="round" />
    </g>
  ),
  weight: (
    <>
      <circle cx="50" cy="24" r="13" fill="none" stroke={G} strokeWidth="8" />
      <path d="M26 38h48l16 48a6 6 0 0 1-6 8H16a6 6 0 0 1-6-8Z" fill={W} />
      <path d="M58 38h16l16 48a6 6 0 0 1-6 8H64c4-20 2-40-6-56Z" fill={T} />
      <path d="M50 52l9 14-9 14-9-14Z" fill={R} />
    </>
  ),
  jug: (
    <>
      {line("M70 34h10c14 0 14 34 0 36H70", W, 9)}
      <path d="M12 10l18 2h40v72a8 8 0 0 1-8 8H32a8 8 0 0 1-8-8V24Z" fill={W} />
      <path d="M24 46h46v38a8 8 0 0 1-8 8H32a8 8 0 0 1-8-8Z" fill={S} />
      <path d="M34 58h10M34 70h10" stroke={W} strokeWidth="4.500" strokeLinecap="round" />
      <path d="M24 46h46v6H24Z" fill={N} opacity="0.4" />
    </>
  ),
  crate: (
    <>
      <path d="M50 6L94 26 50 46 6 26Z" fill={G} />
      <path d="M6 26l44 20v50L6 76Z" fill={O} />
      <path d="M94 26L50 46v50l44-20Z" fill={B} />
      <path d="M28 16l44 20v16l-10 4V41L18 21Z" fill={W} />
    </>
  ),
  letterA: (
    <g fontFamily="var(--font-display)" fontWeight="800" fontSize="86" textAnchor="middle">
      <text x="50" y="85" fill={O}>
        A
      </text>
      <text x="50" y="80" fill={G}>
        A
      </text>
    </g>
  ),
  omega: (
    <g fontFamily="var(--font-display)" fontWeight="800" fontSize="86" textAnchor="middle">
      <text x="50" y="85" fill={S}>
        Ω
      </text>
      <text x="50" y="80" fill={W}>
        Ω
      </text>
    </g>
  ),
  tileZ: (
    <g transform="rotate(-7 50 50)">
      <rect x="12" y="19" width="76" height="74" rx="12" fill={O} />
      <rect x="12" y="10" width="76" height="76" rx="12" fill={G} />
      <text x="50" y="68" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="800" fontSize="58" fill={B}>
        Z
      </text>
    </g>
  ),
  tile5: (
    <g transform="rotate(6 50 50)">
      <rect x="12" y="19" width="76" height="74" rx="12" fill={T} />
      <rect x="12" y="10" width="76" height="76" rx="12" fill={W} />
      <text x="50" y="68" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="800" fontSize="58" fill={N}>
        5
      </text>
    </g>
  ),
};
type Own = keyof typeof OWN;
export type Picture = Own | KnownName;

const HUE: Record<Own, HueId> = {
  web: "violet", peek: "teal", pig: "teal", dna: "indigo", football: "green", basketball: "blue", volleyball: "teal", rugby: "green", hockey: "ice", golf: "ice", baseball: "green", cricket: "green", snooker: "green", bowling: "pink",
  target: "indigo", tennis: "violet", helmet: "teal", pawn: "violet", cards: "green", die: "teal", domino: "orchid", house: "blue", noughts: "blue", tarot: "pink", piano: "indigo", violin: "teal", guitar: "indigo", ukulele: "teal",
  lamp: "violet", lyre: "indigo", calendar: "blue", geometry: "violet", camera: "teal", ruler: "blue", weight: "violet", jug: "pink", crate: "teal", letterA: "violet", omega: "blue", tileZ: "green", tile5: "indigo",
};

/** The first line that fits wins. */
const RULES: [RegExp, Picture][] = [
  [/spider/, "web"],
  [/insect/, "butterfly"],
  [/octopus/, "peek"],
  [/Bactrian/, "cactus"],
  [/dromedary/, "palm"],
  [/giraffe/, "giraffe"],
  [/Wings on a honeybee/, "honey"],
  [/Eyes on a honeybee/, "sunflower"],
  [/lobster/, "wave"],
  [/cow/, "cow"],
  [/housefly/, "flytrap"],
  [/human hand/, "hand"],
  [/Bones in the/, "bone"],
  [/[Tt]eeth/, "tooth"],
  [/heart/, "heart"],
  [/Chromosomes/, "dna"],
  [/ribs|Neck bones/, "person"],
  [/chess/, "pawn"],
  [/tarot/, "tarot"],
  [/deck/, "cards"],
  [/die$|die,/, "die"],
  [/Monopoly/, "house"],
  [/domino/, "domino"],
  [/Sudoku/, "tile5"],
  [/Scrabble/, "tileZ"],
  [/noughts/, "noughts"],
  [/football \(soccer\)/, "football"],
  [/American football/, "helmet"],
  [/rugby/, "rugby"],
  [/basketball/, "basketball"],
  [/volleyball/, "volleyball"],
  [/hockey/, "hockey"],
  [/golf/, "golf"],
  [/baseball/, "baseball"],
  [/cricket/, "cricket"],
  [/snooker/, "snooker"],
  [/bowling/, "bowling"],
  [/Olympic/, "medal"],
  [/darts/, "target"],
  [/tennis/, "tennis"],
  [/piano/, "piano"],
  [/violin|quartet/, "violin"],
  [/guitar/, "guitar"],
  [/ukulele/, "ukulele"],
  [/staff|Symphonies|major scale/, "music"],
  [/Shakespeare/, "feather"],
  [/sonnet|haiku|limerick/, "scroll"],
  [/Ali Baba/, "coins"],
  [/Arabian/, "lamp"],
  [/Jules Verne/, "balloon"],
  [/Snow White/, "apple"],
  [/Heracles/, "temple"],
  [/Muses/, "lyre"],
  [/Ancient World/, "pyramid"],
  [/Harry Potter/, "owl"],
  [/Musketeers/, "swords"],
  [/cat has/, "cat"],
  [/zodiac/, "galaxy"],
  [/pigs/, "pig"],
  [/Hours in a day/, "sun"],
  [/inutes|Hours/, "clock"],
  [/Days|Months|Years/, "calendar"],
  [/angle|Degrees|Sides|Faces on|Edges|Corners|Rubik|Star of David/, "geometry"],
  [/Planets/, "planet"],
  [/Moons of Mars/, "moon"],
  [/carbon/, "diamond"],
  [/helium/, "balloon"],
  [/number of gold/, "coins"],
  [/number of iron/, "weight"],
  [/neon/, "bulb"],
  [/atomic/, "atom"],
  [/boiling|freezing/, "thermometer"],
  [/rainbow/, "cloud"],
  [/Apollo/, "rocket"],
  [/water/, "drop"],
  [/tripod/, "camera"],
  [/Inches|Feet|Centimetres/, "ruler"],
  [/Ounces|Grams/, "weight"],
  [/Pints/, "jug"],
  [/English alphabet/, "letterA"],
  [/Greek alphabet/, "omega"],
  [/flag/, "flag"],
  [/baker/, "cookie"],
  [/Things in/, "crate"],
];

export function pictureOf(label: string): Picture {
  return RULES.find(([rule]) => rule.test(label))?.[1] ?? "atom";
}

export const hueOf = (picture: Picture): HueId => (picture in OWN ? HUE[picture as Own] : knownHue(picture as KnownName));

export function Drawing({ of, className }: { of: Picture; className?: string }) {
  if (!(of in OWN)) return <Known of={of as KnownName} className={className} />;
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden>
      {OWN[of as Own]}
    </svg>
  );
}
