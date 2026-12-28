import type { ReactNode } from "react";
import { Drawing as Known, type Picture as KnownName } from "@/games/hunch/Picture";

/** Drawings for the inventions on the blueprint. What another knowledge game has drawn already is borrowed from there. */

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
const V = "#a47cff";
const T = "rgb(var(--c-t))";
const D = "var(--c-lo)";
const line = (d: string, stroke: string, strokeWidth: number, more?: { opacity?: number; strokeDasharray?: string }) => <path d={d} fill="none" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" {...more} />;
const ring = (cx: number, cy: number, r: number, stroke: string, strokeWidth: number) => <circle cx={cx} cy={cy} r={r} fill="none" stroke={stroke} strokeWidth={strokeWidth} />;
/** Spokes from the middle, as one path. */
const spokes = (n: number, from: number, to: number, turn = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = turn + (i * 2 * Math.PI) / n;
    const at = (r: number) => `${(50 + r * Math.cos(a)).toFixed(1)} ${(50 + r * Math.sin(a)).toFixed(1)}`;
    return `M${at(from)}L${at(to)}`;
  }).join("");

const bike = (
  <>
    {ring(23, 66, 18, W, 6)}
    {ring(77, 66, 18, W, 6)}
    {line("M23 66l17-30h28L48 66ZM40 36l8 30M68 36l9 30", R, 6)}
    {line("M34 28h14M68 36l-4-12h13", G, 6)}
    <circle cx="23" cy="66" r="4.5" fill={G} />
    <circle cx="77" cy="66" r="4.5" fill={G} />
  </>
);

const OWN = {
  toilet: (
    <>
      <path d="M52 8h32a5 5 0 0 1 5 5v34H52Z" fill={W} />
      <path d="M70 8h14a5 5 0 0 1 5 5v34H70Z" fill={T} />
      <path d="M58 16h10" stroke={G} strokeWidth="6" strokeLinecap="round" />
      <path d="M12 46h77c0 18-10 26-24 28l3 18H40l1-19C24 70 12 62 12 46Z" fill={W} />
      <path d="M60 46h29c0 18-10 26-24 28l3 18H56c4-14 8-30 4-46Z" fill={T} />
      <path d="M8 40h50a5 5 0 0 1 0 11H8a5 5 0 0 1 0-11Z" fill={O} />
    </>
  ),
  newspaper: (
    <>
      <path d="M76 26h14v52a10 10 0 0 1-20 0Z" fill={T} />
      <path d="M10 12h66v66c0 6 2 10 4 10H20a10 10 0 0 1-10-10Z" fill={W} />
      <path d="M18 20h50v10H18Z" fill={R} />
      <path d="M18 37h24v22H18Z" fill={G} />
      <path d="M18 59l8-12 7 8 4-5 5 9Z" fill={O} />
      {line("M50 40h16M50 48h16M50 56h16M19 67h47M19 76h34", S, 4)}
    </>
  ),
  microscope: (
    <>
      <path d="M14 82h66v10H14Z" fill={G} />
      <path d="M60 30c20 4 28 34 6 52H50c22-10 22-30 6-36Z" fill={W} />
      <path d="M66 82H54c16-8 22-22 16-34 14 12 12 26-4 34Z" fill={T} />
      <g transform="rotate(24 46 34)">
        <path d="M36 14h20v36H36Z" fill={R} />
        <path d="M46 14h10v36H46Z" fill={O} />
        <path d="M39 2h14v12H39Z" fill={W} />
        <path d="M40 50h12v10H40Z" fill={W} />
      </g>
      <path d="M16 66h38v6H16Z" fill={W} />
      <path d="M22 60h16v6H22Z" fill={L} />
    </>
  ),
  engine: (
    <>
      <path d="M6 88h88v7H6Z" fill={G} />
      <path d="M12 46h22v42H12Z" fill={W} />
      <path d="M24 46h10v42H24Z" fill={T} />
      <path d="M44 34h10l6 54H38Z" fill={O} />
      {line("M14 26L84 16", R, 9)}
      {line("M22 26v22M80 18v40", W, 5)}
      <circle cx="49" cy="21" r="6" fill={G} />
      {ring(76, 68, 17, G, 6)}
      {line("M76 51v34M59 68h34", G, 4)}
      <circle cx="76" cy="68" r="5" fill={R} />
      <path d="M8 18a7 7 0 0 1 10-9 8 8 0 0 1 14-3 6 6 0 0 1 4 9Z" fill={W} opacity="0.8" />
    </>
  ),
  spool: (
    <>
      <path d="M22 10h44l6 14H16Z" fill={G} />
      <path d="M26 24h36v50H26Z" fill={R} />
      <path d="M44 24h18v50H44Z" fill={P} />
      {line("M27 32l34 6M27 42l34 6M27 52l34 6M27 62l34 6", W, 3, { opacity: 0.75 })}
      <path d="M16 74h56l-6 16H22Z" fill={O} />
      {line("M62 66c24 2 8 26 26 22", W, 4)}
      {line("M88 30v58", W, 5)}
      {line("M88 30v8", D, 2)}
    </>
  ),
  battery: (
    <>
      <path d="M38 4h24v12H38Z" fill={T} />
      <path d="M24 14h52a7 7 0 0 1 7 7v67a7 7 0 0 1-7 7H24a7 7 0 0 1-7-7V21a7 7 0 0 1 7-7Z" fill={G} />
      <path d="M50 14h26a7 7 0 0 1 7 7v67a7 7 0 0 1-7 7H50Z" fill={O} />
      <path d="M17 34h66v10H17Z" fill={W} />
      <path d="M56 48L34 74h13l-4 18 24-28H53Z" fill={W} />
    </>
  ),
  stethoscope: (
    <>
      {line("M26 12h-8v24c0 14 9 22 18 22s18-8 18-22V12h-8", W, 7)}
      {line("M36 58c0 20 8 30 22 30s22-12 22-28", R, 7)}
      <circle cx="80" cy="46" r="15" fill={G} />
      <circle cx="80" cy="46" r="8" fill={W} />
      <circle cx="27" cy="12" r="5" fill={O} />
      <circle cx="45" cy="12" r="5" fill={O} />
    </>
  ),
  bicycle: bike,
  magnet: (
    <>
      <path d="M12 46a38 38 0 0 1 76 0v34H66V46a16 16 0 0 0-32 0v34H12Z" fill={R} />
      <path d="M50 8a38 38 0 0 1 38 38v34H66V46a16 16 0 0 0-16-16Z" fill={O} />
      <path d="M12 66h22v18H12ZM66 66h22v18H66Z" fill={W} />
      {line("M23 92v4M12 91l-4 4M34 91l4 4M77 92v4M66 91l-4 4M88 91l4 4", G, 4)}
    </>
  ),
  braille: (
    <>
      <path d="M10 8h80v84H10Z" fill={W} />
      <path d="M58 8h32v84H50Z" fill={T} />
      {[[26, 26], [26, 50], [26, 74], [50, 26], [74, 50], [74, 74]].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r="8" fill={O} />
      ))}
      {[[50, 50], [50, 74], [74, 26]].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r="8" fill={G} opacity="0.5" />
      ))}
    </>
  ),
  morse: (
    <>
      <path d="M8 72h84v18H8Z" fill={B} />
      <path d="M8 72h84v6H8Z" fill={O} />
      <path d="M24 60h12v12H24ZM66 62h12v10H66Z" fill={W} />
      {line("M20 58L78 48", G, 9)}
      <path d="M68 34h20v12H68Z" fill={R} />
      <path d="M12 18h8a4 4 0 0 1 0 8h-8a4 4 0 0 1 0-8ZM34 18h18a4 4 0 0 1 0 8H34a4 4 0 0 1 0-8ZM66 18h2a4 4 0 0 1 0 8h-2a4 4 0 0 1 0-8Z" fill={W} />
    </>
  ),
  saxophone: (
    <>
      {line("M24 12l12 4 8 44c3 18 26 22 32 6l8-26", G, 14)}
      <path d="M72 42l24-8-6 18-12 10-10-4Z" fill={O} />
      <path d="M8 6l18 2 2 8-18 0Z" fill={W} />
      {line("M36 60c0 32 44 38 52 6", O, 6)}
      <circle cx="38" cy="30" r="5" fill={R} />
      <circle cx="41" cy="44" r="5" fill={R} />
      <circle cx="46" cy="58" r="5" fill={R} />
    </>
  ),
  safetypin: (
    <>
      {line("M20 34h54M20 66l46-4", W, 6)}
      {line("M20 34a16 16 0 0 0 0 32", W, 6)}
      {ring(22, 50, 7, W, 5)}
      <path d="M68 24h14c12 6 14 44 0 52H66l-4-10 8-8V42l-6-8Z" fill={G} />
      <path d="M78 24h4c12 6 14 44 0 52h-6c10-14 12-38 2-52Z" fill={O} />
    </>
  ),
  elevator: (
    <>
      <path d="M14 6h72v88H14Z" fill={T} />
      <path d="M22 16h56v78H22Z" fill={D} />
      {line("M50 6v24", W, 4)}
      <path d="M28 28h44v52H28Z" fill={G} />
      <path d="M50 28h22v52H50Z" fill={O} />
      <path d="M33 36h14v38H33ZM53 36h14v38H53Z" fill={W} />
      <circle cx="40" cy="52" r="5" fill={R} />
      <path d="M33 74c0-20 14-20 14 0Z" fill={R} />
    </>
  ),
  dynamite: (
    <>
      <path d="M14 40h18v52H14ZM41 34h18v58H41ZM68 40h18v52H68Z" fill={R} />
      <path d="M24 40h8v52h-8ZM51 34h8v58h-8ZM78 40h8v52h-8Z" fill={O} />
      <path d="M10 54h80v11H10Z" fill={G} />
      <path d="M14 36h18v7H14ZM41 30h18v7H41ZM68 36h18v7H68Z" fill={W} />
      {line("M50 30c0-14 16-6 18-18", W, 4)}
      <path d="M70 0l3 7 8-1-5 6 4 7-8-3-6 5 1-8-7-4 8-1Z" fill={G} />
    </>
  ),
  typewriter: (
    <>
      <path d="M26 4h48v36H26Z" fill={W} />
      {line("M34 14h32M34 23h22", S, 4)}
      <path d="M8 34h84v12H8Z" fill={G} />
      <circle cx="8" cy="40" r="7" fill={R} />
      <circle cx="92" cy="40" r="7" fill={R} />
      <path d="M16 46h68l10 42H6Z" fill={L} />
      <path d="M50 46h34l10 42H50Z" fill={M} />
      <path d={[0, 1, 2].map((r) => [0, 1, 2, 3, 4].map((c) => `M${26 + c * 11 - r * 1.5} ${56 + r * 10}a3.8 3.8 0 1 0 .1 0Z`).join("")).join("")} fill={W} />
    </>
  ),
  telephone: (
    <>
      <path d="M24 48h52l14 42H10Z" fill={R} />
      <path d="M50 48h26l14 42H50Z" fill={O} />
      <path d="M8 26C20 6 80 6 92 26l-2 14H72l-4-10H32l-4 10H10Z" fill={W} />
      <path d="M50 11c18 0 36 5 42 15l-2 14H72l-4-10H50Z" fill={T} />
      <circle cx="50" cy="66" r="16" fill={W} />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <circle key={i} cx={50 + 10.5 * Math.cos((i * 2 * Math.PI) / 8 - 1.5)} cy={66 + 10.5 * Math.sin((i * 2 * Math.PI) / 8 - 1.5)} r="2.5" fill={R} />
      ))}
      <circle cx="50" cy="66" r="5" fill={G} />
    </>
  ),
  gramophone: (
    <>
      <path d="M10 74h60v18H10Z" fill={B} />
      <path d="M40 74h30v18H40Z" fill={D} opacity="0.35" />
      <path d="M14 66h52v8H14Z" fill={W} />
      {line("M38 66V52c0-10 14-10 20-16", G, 6)}
      <path d="M50 34L70 2c18 6 28 24 26 42L64 46Z" fill={G} />
      <path d="M70 2c18 6 28 24 26 42-4-14-14-30-26-42Z" fill={O} />
      <path d="M50 34L78 14l14 24-28 8Z" fill={O} opacity="0.55" />
      {line("M70 84h12v-6", W, 5)}
      <circle cx="40" cy="83" r="4" fill={G} />
    </>
  ),
  bottle: (
    <>
      <path d="M42 2h16v8H42Z" fill={R} />
      <path d="M44 10h12v18c0 8 12 12 12 24 0 8-5 10-5 16s5 8 5 16-4 12-8 12H40c-4 0-8-4-8-12s5-10 5-16-5-8-5-16c0-12 12-16 12-24Z" fill={T} />
      <path d="M46 36c-4 6-10 10-10 18 0 6 4 10 4 16h20c0-6 4-10 4-16 0-8-6-12-10-18Z" fill={B} />
      <path d="M34 48q16 8 32 0v14q-16 8-32 0Z" fill={R} />
      {line("M39 56q6-6 11 0t11 0", W, 4)}
      {line("M41 78v8", W, 4, { opacity: 0.8 })}
    </>
  ),
  ferris: (
    <>
      <path d="M50 46L26 94h8l16-34 16 34h8Z" fill={T} />
      {ring(50, 44, 34, W, 5)}
      <path d={spokes(8, 0, 34).replaceAll(/(\d+\.\d) (\d+\.\d)/g, (_, x, y) => `${x} ${(Number(y) - 6).toFixed(1)}`)} stroke={W} strokeWidth="3" />
      <circle cx="50" cy="44" r="7" fill={G} />
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i * Math.PI) / 4;
        const [x, y] = [50 + 34 * Math.cos(a), 44 + 34 * Math.sin(a)];
        return <path key={i} d={`M${x - 7} ${y - 1}h14v4a7 7 0 0 1-14 0Z`} fill={[R, G, L, O][i % 4]} />;
      })}
      <path d="M18 92h64v5H18Z" fill={G} />
    </>
  ),
  trefoil: (
    <>
      <circle cx="50" cy="50" r="44" fill={G} />
      <path d="M50 6a44 44 0 0 1 0 88Z" fill={O} />
      <circle cx="50" cy="50" r="8" fill={D} />
      {[0, 120, 240].map((a) => (
        <path key={a} d="M43 38L31 17a38 38 0 0 1 38 0L57 38a14 14 0 0 0-14 0Z" fill={D} transform={`rotate(${a} 50 50)`} />
      ))}
    </>
  ),
  antenna: (
    <>
      <path d="M50 40L32 94h9l9-28 9 28h9Z" fill={W} />
      <path d="M50 40l18 54h-9l-9-28Z" fill={T} />
      {line("M42 66h16M38 80h24", W, 4)}
      <circle cx="50" cy="32" r="8" fill={R} />
      {line("M34 18a22 22 0 0 0 0 28M66 18a22 22 0 0 1 0 28", G, 6)}
      {line("M22 8a38 38 0 0 0 0 48M78 8a38 38 0 0 1 0 48", O, 6)}
    </>
  ),
  vacuum: (
    <>
      <path d="M10 62c0-22 14-30 32-30s30 10 30 30v18H10Z" fill={R} />
      <path d="M42 32c18 0 30 10 30 30v18H42Z" fill={O} />
      <circle cx="26" cy="82" r="11" fill={W} />
      <circle cx="58" cy="82" r="11" fill={W} />
      <circle cx="26" cy="82" r="4" fill={D} />
      <circle cx="58" cy="82" r="4" fill={D} />
      {line("M44 34C44 4 84 6 82 38l-2 40", W, 7)}
      <path d="M66 78h30l3 12H64Z" fill={G} />
      <circle cx="32" cy="54" r="8" fill={W} />
    </>
  ),
  fan: (
    <>
      <path d="M46 70h8v18h-8ZM28 86h44v8H28Z" fill={W} />
      <circle cx="50" cy="42" r="36" fill={T} opacity="0.35" />
      {[0, 90, 180, 270].map((a) => (
        <path key={a} d="M50 42C38 34 38 14 50 10c10 2 14 18 0 32Z" fill={a % 180 ? S : W} transform={`rotate(${a + 20} 50 42)`} />
      ))}
      {ring(50, 42, 36, W, 5)}
      <circle cx="50" cy="42" r="6" fill={G} />
    </>
  ),
  television: (
    <>
      {line("M50 24L32 4M50 24L70 6", W, 4)}
      <path d="M14 22h72a7 7 0 0 1 7 7v49a7 7 0 0 1-7 7H14a7 7 0 0 1-7-7V29a7 7 0 0 1 7-7Z" fill={O} />
      <path d="M20 85h9l-4 10h-7ZM71 85h9l2 10h-7Z" fill={B} />
      <path d="M22 32h36a7 7 0 0 1 7 7v28a7 7 0 0 1-7 7H22a7 7 0 0 1-7-7V39a7 7 0 0 1 7-7Z" fill={S} />
      <path d="M22 32h14L20 72a7 7 0 0 1-5-5V39a7 7 0 0 1 7-7Z" fill={W} opacity="0.7" />
      <circle cx="79" cy="42" r="6" fill={G} />
      <circle cx="79" cy="58" r="6" fill={W} />
      {line("M74 70h10M74 77h10", B, 3)}
    </>
  ),
  petri: (
    <>
      <circle cx="50" cy="50" r="44" fill={W} />
      <circle cx="50" cy="50" r="37" fill={G} />
      <path d="M50 13a37 37 0 0 1 0 74 44 44 0 0 0 0-74Z" fill={O} opacity="0.6" />
      <circle cx="38" cy="38" r="15" fill={L} />
      <circle cx="38" cy="38" r="8" fill={W} />
      {[[66, 34, 4], [72, 48, 5], [62, 60, 4], [48, 70, 5], [32, 66, 4], [68, 70, 3.5]].map(([x, y, r]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill={R} />
      ))}
    </>
  ),
  pan: (
    <>
      {line("M66 62l28 28", B, 10)}
      <circle cx="42" cy="42" r="38" fill={T} />
      <circle cx="42" cy="42" r="30" fill={D} />
      <path d="M24 40c-4-14 14-20 22-12 12-6 24 6 16 16 4 12-10 18-18 12-12 6-24-4-20-16Z" fill={W} />
      <circle cx="42" cy="41" r="8.5" fill={G} />
    </>
  ),
  pen: (
    <g transform="rotate(38 50 50)">
      <path d="M40 16h20v52H40Z" fill={R} />
      <path d="M50 16h10v52H50Z" fill={O} />
      <path d="M40 2h20v14H40Z" fill={G} />
      <path d="M40 68h20l-7 22h-6Z" fill={W} />
      <path d="M50 68h10l-7 22h-3Z" fill={T} />
      <circle cx="50" cy="93" r="4" fill={G} />
      {line("M64 8v34", W, 5)}
    </g>
  ),
  computer: (
    <>
      <path d="M16 8h68a6 6 0 0 1 6 6v46a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6V14a6 6 0 0 1 6-6Z" fill={W} />
      <path d="M66 8h18a6 6 0 0 1 6 6v46a6 6 0 0 1-6 6H60Z" fill={T} />
      <path d="M20 17h60v38H20Z" fill={N} />
      {line("M27 27h20M27 36h32M27 45h14", L, 4.5)}
      <path d="M38 66h24v8H38Z" fill={T} />
      <path d="M10 74h80l6 18H4Z" fill={G} />
      {line("M20 81h60M17 87h50", O, 3.5)}
    </>
  ),
  chip: (
    <>
      <path d={[20, 35, 50, 65, 80].map((x) => `M${x - 3} 4h6v92h-6ZM4 ${x - 3}h92v6H4Z`).join("")} fill={G} />
      <path d="M22 16h56a6 6 0 0 1 6 6v56a6 6 0 0 1-6 6H22a6 6 0 0 1-6-6V22a6 6 0 0 1 6-6Z" fill={M} />
      <path d="M50 16h28a6 6 0 0 1 6 6v56a6 6 0 0 1-6 6H50Z" fill={L} opacity="0.55" />
      <path d="M34 34h32v32H34Z" fill={W} />
      <path d="M50 34h16v32H50Z" fill={T} />
      <circle cx="26" cy="26" r="4" fill={W} />
    </>
  ),
  kidney: (
    <>
      {line("M50 16v80M50 40H38M50 40h12", G, 6)}
      <path d="M40 30c-6-20-34-14-34 14s20 40 32 30c8-8-2-18-2-26s6-10 4-18Z" fill={R} />
      <path d="M60 30c6-20 34-14 34 14S74 84 62 74c-8-8 2-18 2-26s-6-10-4-18Z" fill={P} />
      {line("M16 40c0-10 6-15 13-15M84 40c0-10-6-15-13-15", W, 4, { opacity: 0.8 })}
    </>
  ),
  sputnik: (
    <>
      {line("M44 46L4 24M46 52L6 60M54 58L26 96M60 60L50 98", W, 4)}
      <circle cx="62" cy="40" r="26" fill={W} />
      <path d="M62 14a26 26 0 0 1 0 52 34 34 0 0 0 0-52Z" fill={T} />
      <path d="M36 40a26 8 0 0 0 52 0" fill="none" stroke={O} strokeWidth="4" />
      <circle cx="52" cy="28" r="5" fill={G} />
    </>
  ),
  brick: (
    <>
      <path d="M10 38h80v46H10Z" fill={R} />
      <path d="M50 38h40v46H50Z" fill={O} opacity="0.75" />
      <path d="M10 38h80v7H10Z" fill={P} />
      {[16, 39, 62].map((x) => (
        <g key={x}>
          <path d={`M${x} 24h22v14H${x}Z`} fill={R} />
          <path d={`M${x + 11} 24h11v14h-11Z`} fill={O} opacity="0.75" />
          <path d={`M${x} 24a11 4 0 0 1 22 0 11 4 0 0 1-22 0Z`} fill={P} />
        </g>
      ))}
    </>
  ),
  laser: (
    <>
      <path d="M4 38h40v24H4Z" fill={W} />
      <path d="M4 50h40v12H4Z" fill={T} />
      <path d="M44 43h8v14h-8Z" fill={G} />
      {line("M54 50h36", R, 7)}
      {line("M54 50h36", W, 2.5)}
      <path d="M90 50l-9-6 3-11 7 9 9-5-5 9 6 8-10-2-7 9-1-11Z" fill={G} />
      <path d="M12 62h8v18h-8ZM30 62h8v18h-8ZM6 78h38v7H6Z" fill={O} />
    </>
  ),
  pills: (
    <>
      <path d="M12 14h76a6 6 0 0 1 6 6v60a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6V20a6 6 0 0 1 6-6Z" fill={W} />
      <path d="M62 14h26a6 6 0 0 1 6 6v60a6 6 0 0 1-6 6H54Z" fill={T} />
      {[0, 1, 2].flatMap((r) => [0, 1, 2, 3].map((c) => <circle key={`${r}${c}`} cx={20 + c * 20} cy={30 + r * 20} r="7" fill={r === 2 && c > 1 ? G : R} />))}
    </>
  ),
  astronaut: (
    <>
      <path d="M22 96V74c0-12 12-18 28-18s28 6 28 18v22Z" fill={W} />
      <path d="M50 56c16 0 28 6 28 18v22H50Z" fill={T} />
      <circle cx="50" cy="34" r="30" fill={W} />
      <path d="M50 4a30 30 0 0 1 0 60Z" fill={T} />
      <path d="M28 34c0-14 10-20 22-20s22 6 22 20-10 18-22 18-22-4-22-18Z" fill={O} />
      <path d="M34 32c0-8 6-12 12-12" fill="none" stroke={G} strokeWidth="5" strokeLinecap="round" />
      <path d="M40 72h20v12H40Z" fill={R} />
    </>
  ),
  mouse: (
    <>
      {line("M50 30C50 8 80 20 82 2", W, 5)}
      <path d="M50 28c18 0 28 12 28 30v8c0 18-12 30-28 30S22 84 22 66v-8c0-18 10-30 28-30Z" fill={W} />
      <path d="M50 28c18 0 28 12 28 30v8c0 18-12 30-28 30Z" fill={T} />
      <path d="M22 58h56" stroke={D} strokeWidth="3" />
      <path d="M50 28v30" stroke={D} strokeWidth="3" />
      <path d="M46 38a4 4 0 0 1 8 0v9a4 4 0 0 1-8 0Z" fill={O} />
    </>
  ),
  pong: (
    <>
      <path d="M12 12h76a6 6 0 0 1 6 6v58a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6V18a6 6 0 0 1 6-6Z" fill={N} />
      {line("M50 18v58", T, 3, { strokeDasharray: "4 8" })}
      <path d="M14 26h8v24h-8ZM78 44h8v24h-8Z" fill={W} />
      <path d="M58 40h9v9h-9Z" fill={G} />
      {line("M26 30l28 12", G, 3, { opacity: 0.6, strokeDasharray: "2 7" })}
    </>
  ),
  barcode: (
    <>
      <path d="M6 16h88v68H6Z" fill={W} />
      <path d={[[13, 5], [21, 3], [27, 7], [37, 3], [43, 5], [51, 8], [62, 3], [68, 5], [76, 3], [81, 6]].map(([x, w]) => `M${x} 24h${w}v42h-${w}Z`).join("")} fill={D} />
      {line("M14 75h72", V, 5, { strokeDasharray: "5 9" })}
      {line("M0 46h100", R, 4)}
    </>
  ),
  cube: (
    <>
      <path d="M50 4l42 21v48L50 96 8 73V25Z" fill={D} />
      {[0, 1, 2].flatMap((r) =>
        [0, 1, 2].map((c) => (
          <g key={`${r}${c}`}>
            <path d={`M${11 + c * 13.2} ${30 + c * 6.6 + r * 15.3}l10.5 5.3v11.6l-10.5-5.3Z`} fill={[R, G, R, W, R, O, G, W, R][r * 3 + c]} />
            <path d={`M${89 - c * 13.2} ${30 + c * 6.6 + r * 15.3}l-10.5 5.3v11.6l10.5-5.3Z`} fill={[S, L, G, S, S, R, L, W, S][r * 3 + c]} />
            <path d={`M50 ${7.5 + (r + c) * 6.7}l11.5 5.8-11.5 5.8-11.5-5.8Z`} transform={`translate(${(c - r) * 13.3} 0)`} fill={[W, O, W, G, W, L, W, S, W][r * 3 + c]} />
          </g>
        )),
      )}
    </>
  ),
  baby: (
    <>
      <circle cx="50" cy="46" r="36" fill="#ffdcb2" />
      <path d="M50 10a36 36 0 0 1 0 72 46 46 0 0 0 0-72Z" fill={O} opacity="0.4" />
      <circle cx="13" cy="48" r="7" fill="#ffdcb2" />
      <circle cx="87" cy="48" r="7" fill="#ffdcb2" />
      {line("M50 11c-4-10 10-12 8-3", B, 4)}
      <circle cx="37" cy="44" r="4.5" fill={D} />
      <circle cx="63" cy="44" r="4.5" fill={D} />
      <circle cx="28" cy="56" r="6" fill={P} />
      <circle cx="72" cy="56" r="6" fill={P} />
      <circle cx="50" cy="64" r="11" fill={S} />
      {ring(50, 64, 5, W, 4)}
      <path d="M22 90c8-8 48-8 56 0v8H22Z" fill={L} />
    </>
  ),
  cassette: (
    <>
      <path d="M12 18h76a6 6 0 0 1 6 6v52a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6V24a6 6 0 0 1 6-6Z" fill={O} />
      <path d="M15 26h70v34H15Z" fill={W} />
      <path d="M15 26h70v8H15Z" fill={R} />
      <path d="M28 40h44v15H28Z" fill={D} />
      <circle cx="35" cy="47.5" r="8" fill={W} />
      <circle cx="65" cy="47.5" r="8" fill={W} />
      <circle cx="35" cy="47.5" r="3" fill={D} />
      <circle cx="65" cy="47.5" r="3" fill={D} />
      <path d="M28 82l5-14h34l5 14Z" fill={G} />
    </>
  ),
  disc: (
    <>
      <circle cx="50" cy="50" r="45" fill={T} />
      <path d="M50 50L22 15A45 45 0 0 1 62 7Z" fill={P} />
      <path d="M50 50L62 7a45 45 0 0 1 26 20Z" fill={G} />
      <path d="M50 50l28 35A45 45 0 0 1 38 93Z" fill={L} />
      <path d="M50 50L38 93a45 45 0 0 1-26-20Z" fill={S} />
      <circle cx="50" cy="50" r="16" fill={W} />
      <circle cx="50" cy="50" r="7" fill={N} />
    </>
  ),
  gameboy: (
    <>
      <path d="M24 4h52a6 6 0 0 1 6 6v68a18 18 0 0 1-18 18H24a6 6 0 0 1-6-6V10a6 6 0 0 1 6-6Z" fill={W} />
      <path d="M60 4h16a6 6 0 0 1 6 6v68a18 18 0 0 1-18 18H54Z" fill={T} />
      <path d="M26 12h48v38H26Z" fill={V} />
      <path d="M33 18h34v26H33Z" fill={L} />
      <path d="M40 34h6v-6h8v6h6v5H40Z" fill={M} />
      <path d="M29 60h6v-6h7v6h6v7h-6v6h-7v-6h-6Z" fill={D} />
      <circle cx="70" cy="60" r="5" fill={R} />
      <circle cx="59" cy="67" r="5" fill={R} />
      {line("M36 84l7-3M48 84l7-3", V, 4)}
    </>
  ),
  speech: (
    <>
      <path d="M14 10h72a8 8 0 0 1 8 8v42a8 8 0 0 1-8 8H46L24 90V68H14a8 8 0 0 1-8-8V18a8 8 0 0 1 8-8Z" fill={L} />
      <path d="M54 10h32a8 8 0 0 1 8 8v42a8 8 0 0 1-8 8H50Z" fill={M} />
      <circle cx="28" cy="39" r="7" fill={W} />
      <circle cx="50" cy="39" r="7" fill={W} />
      <circle cx="72" cy="39" r="7" fill={W} />
    </>
  ),
  satellite: (
    <g transform="rotate(-28 50 50)">
      <path d="M-4 38h34v24H-4ZM70 38h34v24H70Z" fill={N} />
      <path d="M-4 38h34v24H-4ZM70 38h34v24H70ZM7 38v24M18 38v24M81 38v24M92 38v24M-4 50h34M70 50h34" fill="none" stroke={S} strokeWidth="2.5" />
      <path d="M30 47h40v6H30Z" fill={W} />
      <path d="M38 26h24v48H38Z" fill={G} />
      <path d="M50 26h12v48H50Z" fill={O} />
      <path d="M34 14h32c0 10-8 14-16 14s-16-4-16-14Z" fill={W} />
      {line("M50 14V2", W, 4)}
      <circle cx="50" cy="2" r="4" fill={R} />
    </g>
  ),
  gamepad: (
    <>
      <path d="M24 26h52c14 0 22 30 20 46-2 14-16 12-22 2l-6-10H32l-6 10C20 84 6 86 4 72 2 56 10 26 24 26Z" fill={W} />
      <path d="M50 26h26c14 0 22 30 20 46-2 14-16 12-22 2l-6-10H50Z" fill={T} />
      <path d="M20 42h7v-7h7v7h7v7h-7v7h-7v-7h-7Z" fill={D} />
      <circle cx="72" cy="36" r="4.5" fill={G} />
      <circle cx="81" cy="45" r="4.5" fill={R} />
      <circle cx="63" cy="45" r="4.5" fill={L} />
      <circle cx="72" cy="54" r="4.5" fill={S} />
    </>
  ),
  sheep: (
    <>
      <path d="M32 72h8v22h-8ZM60 72h8v22h-8Z" fill={D} />
      <path d="M24 72c-14 0-18-18-6-24-4-14 14-22 22-14 6-12 26-10 28 2 14-4 24 12 14 22 8 12-6 22-16 16-6 10-22 10-26 2-6 4-12 2-16-4Z" fill={W} />
      <path d="M68 36c14-4 24 12 14 22 8 12-6 22-16 16-6 10-16 10-22 6 22-4 32-24 24-44Z" fill={T} />
      <path d="M4 38c0-12 26-12 26 2 0 14-6 22-13 22S4 52 4 38Z" fill={D} />
      <circle cx="12" cy="42" r="3" fill={W} />
      <circle cx="22" cy="42" r="3" fill={W} />
      <path d="M8 32c0-10 18-10 20 0-6 4-14 4-20 0Z" fill={W} />
    </>
  ),
  thumb: (
    <>
      <path d="M8 44h20v46H8Z" fill={W} />
      <path d="M34 46l14-14c4-8 2-18 4-24 10-2 14 8 10 26h24c8 0 8 12 2 13 6 2 5 12-2 13 5 2 4 12-3 12 4 3 2 12-5 12H46c-6 0-8-4-12-4Z" fill={G} />
      <path d="M62 34h24c8 0 8 12 2 13 6 2 5 12-2 13 5 2 4 12-3 12 4 3 2 12-5 12H60c8-16 8-34 2-50Z" fill={O} />
    </>
  ),
  play: (
    <>
      <path d="M20 16h60a16 16 0 0 1 16 16v36a16 16 0 0 1-16 16H20A16 16 0 0 1 4 68V32a16 16 0 0 1 16-16Z" fill={R} />
      <path d="M56 16h24a16 16 0 0 1 16 16v36a16 16 0 0 1-16 16H44Z" fill={O} opacity="0.75" />
      <path d="M40 32l30 18-30 18Z" fill={W} />
    </>
  ),
  jet: (
    <>
      <path d="M52 40L30 6h12l32 34ZM52 58L28 92h12l34-34Z" fill={S} />
      <path d="M52 40L30 6h6l26 34ZM52 58L28 92h6l28-34Z" fill={W} />
      <path d="M12 44L2 26h9l15 18ZM12 54L2 72h9l15-18Z" fill={R} />
      <path d="M8 49c6-10 60-12 74-10 10 2 16 6 16 10s-6 8-16 10C68 61 14 59 8 49Z" fill={W} />
      <path d="M8 49h90c0 4-6 8-16 10C68 61 14 59 8 49Z" fill={T} />
      <path d="M80 42c6 0 11 3 13 5H80Z" fill={O} />
      {line("M30 46h40", O, 4, { strokeDasharray: "1 8" })}
      {line("M4 14h14M0 86h14", W, 4, { opacity: 0.6 })}
    </>
  ),
  seatbelt: (
    <>
      <path d="M36 2h28v16H36Z" fill={G} />
      <path d="M28 20h44a8 8 0 0 1 8 8v44H20V28a8 8 0 0 1 8-8Z" fill={O} />
      <path d="M50 20h22a8 8 0 0 1 8 8v44H50Z" fill={B} opacity="0.55" />
      <path d="M12 70h76v16a8 8 0 0 1-8 8H20a8 8 0 0 1-8-8Z" fill={G} />
      {line("M70 22L28 72M18 76h64", W, 9)}
      <path d="M20 66h18v18H20Z" fill={R} />
      <path d="M25 72h8v6h-8Z" fill={W} />
    </>
  ),
  tunnel: (
    <>
      <path d="M2 94V54a48 48 0 0 1 96 0v40Z" fill={T} />
      <path d="M14 94V54a36 36 0 0 1 72 0v40Z" fill={D} />
      <path d="M28 82V52c0-14 8-22 22-22s22 8 22 22v30Z" fill={W} />
      <path d="M50 30c14 0 22 8 22 22v30H50Z" fill={S} />
      <path d="M35 52c0-8 6-12 15-12s15 4 15 12v6H35Z" fill={N} />
      <path d="M28 66h44v7H28Z" fill={G} />
      <circle cx="36" cy="77" r="4" fill={O} />
      <circle cx="64" cy="77" r="4" fill={O} />
      {line("M34 86L24 96M66 86l10 10M30 92h40", W, 4)}
    </>
  ),
  blackhole: (
    <>
      <circle cx="50" cy="50" r="44" fill={O} opacity="0.35" />
      <circle cx="50" cy="50" r="36" fill={O} />
      <path d="M50 14a36 36 0 0 1 0 72 50 50 0 0 0 0-72Z" fill={R} />
      <path d="M18 62a34 34 0 0 0 64 0c-14 14-50 14-64 0Z" fill={G} />
      <circle cx="50" cy="48" r="19" fill={D} />
      {ring(50, 48, 21, G, 3)}
    </>
  ),
};
type Own = keyof typeof OWN;
export type Picture = Own | KnownName;

/** The picture for each entry in data.ts, by its name. */
const PICTURE: Record<string, Picture> = {
  "Copernicus's Sun-centred universe": "sun", "The Mercator map projection": "globe", "Harington's flushing toilet": "toilet", "The printed newspaper": "newspaper", "The telescope": "telescope", "Kepler's laws of planetary motion": "planet", "Jupiter's four largest moons": "planet", Logarithms: "book", "The circulation of the blood": "heart", "Pascal's calculating machine": "gear", "The mercury barometer": "thermometer", "The pendulum clock": "clock", "Living cells, named and drawn": "microscope", "Bacteria seen under a microscope": "microscope", "The speed of light measured": "planet", "Newton's laws of motion and gravity": "apple",
  "The steam engine (Newcomen's)": "engine", "The mercury thermometer": "thermometer", "The flying shuttle": "spool", "The Celsius temperature scale": "thermometer", "Hydrogen identified as an element": "flask", "The Encyclopaedia Britannica": "book", "Watt's improved steam engine": "engine", "Oxygen isolated": "flask", "The planet Uranus": "planet", "The first crewed balloon flight": "balloon", "The smallpox vaccine": "syringe",
  "The electric battery": "battery", "The steam railway locomotive": "train", "The stethoscope": "stethoscope", "The bicycle's ancestor, the running machine": "bicycle", "Electricity and magnetism linked": "compass", "The electric motor principle": "magnet", "Ohm's law": "omega", "Braille writing": "braille", "Electromagnetic induction": "magnet", "Colt's revolver": "target", "Photography (the daguerreotype)": "camera", "The postage stamp": "letter", "Morse's telegraph": "morse", "The planet Neptune": "planet", "Surgical anaesthesia with ether": "flask", "The saxophone": "saxophone", "The safety pin": "safetypin", "The safety elevator": "elevator", "Cholera traced to a water pump": "drop", "The Bessemer steel process": "flame", "The first transatlantic telegraph cable": "morse", "Darwin's theory of evolution": "turtle", "The London Underground": "train", "Maxwell's equations of electromagnetism": "magnet", Dynamite: "dynamite", "Antiseptic surgery": "hand", "The typewriter (Sholes and Glidden)": "typewriter", "The periodic table": "atom", "The telephone": "telephone", "The phonograph": "gramophone", "Edison's light bulb": "bulb", "The rabies vaccine": "dog", "The petrol-powered car (Benz)": "car", "Coca-Cola": "bottle", "The gramophone record": "gramophone", "The pneumatic tyre": "wheel", "The Ferris wheel": "ferris", "X-rays": "bone", "The first public cinema screening": "film", Radioactivity: "trefoil", "The electron": "atom", "The diesel engine": "gear",
  "The first radio signal across the Atlantic": "antenna", "Blood groups": "blood", "The powered vacuum cleaner": "vacuum", "Air conditioning": "fan", "The aeroplane": "plane", "Einstein's special relativity": "clock", "Bakelite, the first fully synthetic plastic": "telephone", "The Ford Model T": "car", "Stainless steel": "cutlery", "The moving assembly line for cars": "gear", Insulin: "syringe", "The liquid-fuelled rocket": "rocket", Television: "television", Penicillin: "petri", "The expanding universe": "galaxy", "The dwarf planet Pluto": "planet", "The neutron": "atom", Radar: "antenna", Nylon: "spool", Monopoly: "die", Teflon: "pan", "The ballpoint pen": "pen", "Nuclear fission": "atom", "Photocopying (xerography)": "newspaper", "The jet aeroplane": "jet", "The first nuclear reactor": "trefoil", "ENIAC, the first general-purpose electronic computer": "computer", "The transistor": "chip", "The instant camera": "camera", "The jet airliner": "jet", "The structure of DNA": "dna", "The first successful kidney transplant": "kidney", "The polio vaccine": "syringe", "Sputnik, the first artificial satellite": "sputnik", "The LEGO brick": "brick", "The integrated circuit (microchip)": "chip", "The implanted pacemaker": "heart", "The three-point seat belt": "seatbelt", "The laser": "laser", "The contraceptive pill": "pills", "The first human in space": "astronaut", Kevlar: "glove", "The first human heart transplant": "heart", "The computer mouse": "mouse", "The Moon landing": "moon", "The microprocessor": "chip", "Email between computers": "letter", Pong: "pong", "The handheld mobile phone call": "phone", "The barcode at the till": "barcode", "The Rubik's Cube": "cube", "Concorde passenger flights": "jet", "The first MRI scan of a human": "brain", "The Voyager probes": "satellite", "The first IVF baby": "baby", "The Sony Walkman": "cassette", "The Space Shuttle": "rocket", "The IBM PC": "computer", "The compact disc": "disc", "The Apple Macintosh": "computer", "The Game Boy": "gameboy", "The World Wide Web": "globe", "The Hubble Space Telescope": "satellite", "The first text message (SMS)": "speech", "The Channel Tunnel": "tunnel", "The PlayStation": "gamepad", "A planet around a Sun-like star": "planet", "Dolly the cloned sheep": "sheep", "Wi-Fi": "wifi", Google: "magnifier", "The International Space Station": "satellite", Wikipedia: "book", "The iPod": "music", "The Human Genome Project": "dna", Facebook: "thumb", YouTube: "play", Twitter: "bird", "The iPhone": "tablet", "The Large Hadron Collider": "atom", Bitcoin: "coins", "The iPad": "tablet", "The Higgs boson": "atom", "CRISPR gene editing": "dna", "Gravitational waves": "galaxy", "A photo of a black hole": "blackhole",
};
export const pictureOf = (name: string): Picture => PICTURE[name] ?? "gear";

export function Drawing({ of, className }: { of: Picture; className?: string }) {
  if (!(of in OWN)) return <Known of={of as KnownName} className={className} />;
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden>
      {OWN[of as Own]}
    </svg>
  );
}
