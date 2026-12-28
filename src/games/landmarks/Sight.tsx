import type { ReactNode } from "react";
import { Drawing as Known, type Picture as KnownName } from "@/games/hunch/Picture";
import type { Landmark } from "./data";

/**
 * The landmarks themselves, drawn for a postcard: everything stands on a line near the bottom of the square, so any
 * sight can stand in any scene. A few that are built alike share a drawing.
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
const both = (half: ReactNode) => (
  <>
    {half}
    <g transform="matrix(-1 0 0 1 100 0)">{half}</g>
  </>
);
const water = (y = 88) => (
  <>
    <path d={`M-90 ${y}h280v14H-90Z`} fill={S} />
    {line(`M-90 ${y}q7-6 14 0t14 0${" 14 0".repeat(18)}`, W, 4)}
  </>
);
/** Windows in rows, as one path. */
const panes = (x: number, y: number, cols: number, rows: number, dx: number, dy: number, w: number, h: number) =>
  Array.from({ length: cols * rows }, (_, i) => `M${x + (i % cols) * dx} ${y + Math.floor(i / cols) * dy}h${w}v${h}h${-w}Z`).join("");

function needle(top: ReactNode, saucer: string) {
  return (
    <>
      {line("M50 30V2", R, 3.6)}
      <path d="M40 94l7-58h6l7 58h-7l-3-34-3 34Z" fill={W} />
      <path d="M50 36h3l7 58h-7l-3-34Z" fill={T} />
      <path d="M43 70h14v5H43Z" fill={T} />
      {top}
      <path d="M22 32c0-5 12-8 28-8s28 3 28 8-12 9-28 9-28-4-28-9Z" fill={saucer} />
      <path d="M22 32c0-3 12-5 28-5s28 2 28 5c-8 3-48 3-56 0Z" fill={W} opacity="0.55" />
      <path d="M34 22c0-4 6-7 16-7s16 3 16 7c0 3-32 3-32 0Z" fill={W} />
    </>
  );
}

function mosque(dome: string, shade: string, wall = W) {
  return (
    <>
      {both(
        <>
          <path d="M6 34h9v60H6Z" fill={wall} />
          <path d="M4 40h13v5H4ZM4 62h13v5H4Z" fill={G} />
          <path d="M4 34c0-8 6-12 6.5-20 .5 8 6.5 12 6.5 20Z" fill={dome} />
        </>,
      )}
      <path d="M22 56h56v38H22Z" fill={wall} />
      <path d="M50 56h28v38H50Z" fill={T} opacity="0.7" />
      <path d="M28 56c-8-22 14-28 22-42 8 14 30 20 22 42Z" fill={dome} />
      <path d="M50 14c8 14 30 20 22 42H58c10-16 4-30-8-42Z" fill={shade} />
      {line("M50 14V5", G, 3.6)}
      <path d="M39 94V74c0-6 6-10 11-13 5 3 11 7 11 13v20Z" fill={O} />
      <path d="M44 94V77c0-3 3-6 6-8 3 2 6 5 6 8v17Z" fill={D} />
      <path d="M26 66h7v12h-7ZM67 66h7v12h-7Z" fill={dome} />
    </>
  );
}

function stupa(main: string, shade: string) {
  return (
    <>
      {line("M50 22V2", G, 4)}
      <path d="M42 34L50 10l8 24Z" fill={main} />
      <path d="M50 10l8 24h-8Z" fill={shade} />
      <path d="M40 34h20l2 6H38Z" fill={W} />
      <path d="M38 40h24c2 14 8 20 14 28H24c6-8 12-14 14-28Z" fill={main} />
      <path d="M50 40h12c2 14 8 20 14 28H56c4-10 0-20-6-28Z" fill={shade} />
      <path d="M18 68h64v9H18Z" fill={W} />
      <path d="M10 77h80v9H10Z" fill={main} />
      <path d="M50 77h40v9H50Z" fill={shade} />
      <path d="M2 86h96v8H2Z" fill={W} />
      {both(<path d="M8 77l5-13 5 13Z" fill={main} />)}
    </>
  );
}

function stoneBridge(top: ReactNode) {
  return (
    <>
      {top}
      <path d="M-4 66C20 46 80 46 104 66v26H88C84 66 16 66 12 92H-4Z" fill={G} />
      <path d="M12 92C16 66 84 66 88 92h-9C74 74 26 74 21 92Z" fill={O} />
      {line("M-4 66C20 46 80 46 104 66", W, 6)}
      {water(90)}
    </>
  );
}

function stepPyramid(main: string, shade: string) {
  return (
    <>
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <path d={`M${2 + i * 8} ${80 - i * 13}h${96 - i * 16}l4 14H${-2 + i * 8}Z`} fill={main} />
          <path d={`M50 ${80 - i * 13}h${48 - i * 8}l4 14H50Z`} fill={shade} />
        </g>
      ))}
      <path d="M38 12h24v16H38Z" fill={W} />
      <path d="M34 7h32v6H34Z" fill={main} />
      <path d="M45 17h10v11H45Z" fill={D} />
      <path d="M43 28h14l5 66H38Z" fill={W} />
      <path d="M42 36h16M41.5 46h17M41 56h18M40 66h20M39.5 76h21M39 86h22" stroke={T} strokeWidth="3" />
    </>
  );
}

const spire = (x: number, y: number, w: number, fill: string, shade: string) => (
  <g key={x}>
    <path d={`M${x - w} 94C${x - w} 60 ${x - w * 0.7} ${y + 22} ${x} ${y}C${x + w * 0.7} ${y + 22} ${x + w} 60 ${x + w} 94Z`} fill={fill} />
    <path d={`M${x} ${y}C${x + w * 0.7} ${y + 22} ${x + w} 60 ${x + w} 94H${x + w * 0.2}C${x + w * 0.4} 60 ${x + w * 0.2} ${y + 26} ${x} ${y}Z`} fill={shade} />
    <circle cx={x} cy={y - 1} r="3.4" fill={R} />
    <path d={`M${x - w * 0.45} ${y + 34}h${w * 0.9}M${x - w * 0.55} ${y + 44}h${w * 1.1}M${x - w * 0.6} ${y + 54}h${w * 1.2}`} stroke={D} strokeWidth="2.6" strokeLinecap="round" opacity="0.55" />
  </g>
);

const onion = (x: number, y: number, r: number, fill: string, stripe: string, wall: string) => (
  <g key={x}>
    <path d={`M${x - r * 0.72} ${y + r}h${r * 1.44}V94h${-r * 1.44}Z`} fill={wall} />
    <path d={`M${x - r * 0.4} ${y + r + 8}h${r * 0.8}v${r}h${-r * 0.8}Z`} fill={W} />
    <path d={`M${x} ${y - r * 1.5}c${r * 0.3} ${r * 0.9} ${r * 1.1} ${r * 0.9} ${r} ${r * 1.7}c0 ${r * 0.5}-${r * 0.3} ${r * 0.7}-${r * 0.4} ${r * 0.9}h${-r * 1.2}c-${r * 0.1}-${r * 0.2}-${r * 0.4}-${r * 0.4}-${r * 0.4}-${r * 0.9}c-${r * 0.1}-${r * 0.8} ${r * 0.7}-${r * 0.8} ${r}-${r * 1.7}Z`} fill={fill} />
    <path d={`M${x - r * 0.5} ${y - r * 0.3}l${r * 0.7} ${r * 1.2}M${x + r * 0.1} ${y - r * 0.6}l${r * 0.6} ${r * 1.2}`} stroke={stripe} strokeWidth={r * 0.2} strokeLinecap="round" />
    <path d={`M${x} ${y - r * 1.3}v-6`} stroke={G} strokeWidth="2.6" strokeLinecap="round" />
  </g>
);

const stacks = (rock: string, shade: string, green: boolean) => (
  <>
    <path d="M56 92V40c4-14 20-14 26 0l4 52Z" fill={rock} />
    <path d="M70 30c6 1 10 4 12 10l4 52H72c4-24 4-44-2-62Z" fill={shade} />
    <path d="M12 92V56c2-12 18-14 24 0l3 36Z" fill={rock} />
    <path d="M26 47c5 2 8 4 10 9l3 36H28c2-18 2-32-2-45Z" fill={shade} />
    <path d="M88 92V66c4-8 12-6 14 0v26Z" fill={rock} />
    {green && <path d="M54 46c2-20 28-22 32 0-8 6-12-2-16 3-6-4-10 3-16-3ZM10 60c2-16 24-18 28 0-6 5-9-1-14 3-5-3-9 1-14-3Z" fill={L} />}
    {water()}
  </>
);

const OWN = {
  belem: (
    <>
      <path d="M12 62h76v32H12Z" fill={W} />
      <path d="M30 22h40v72H30Z" fill={W} />
      <path d="M50 22h20v40h18v32H50Z" fill={T} />
      <path d="M12 56h8v8h-8ZM26 56h8v8h-8ZM66 56h8v8h-8ZM80 56h8v8h-8ZM30 14h8v9h-8ZM46 14h8v9h-8ZM62 14h8v9h-8Z" fill={W} />
      <path d="M22 26a8 9 0 0 1 16 0ZM62 26a8 9 0 0 1 16 0ZM6 64a7 8 0 0 1 14 0ZM80 64a7 8 0 0 1 14 0Z" fill={O} />
      <path d="M44 34h12v14H44Z" fill={D} />
      <path d={panes(20, 72, 5, 1, 14, 0, 6, 8)} fill={D} />
      {water()}
    </>
  ),
  bigben: (
    <>
      <path d="M50 0L64 24H36Z" fill={L} />
      <path d="M50 0l14 24H50Z" fill={M} />
      <path d="M33 22h34v28H33Z" fill={G} />
      <path d="M50 22h17v28H50Z" fill={O} />
      <circle cx="50" cy="36" r="11.5" fill={W} />
      {line("M50 29v7l5 3", D, 3)}
      <path d="M36 50h28v44H36Z" fill={G} />
      <path d="M50 50h14v44H50Z" fill={O} />
      <path d="M42 56v32M50 56v32M58 56v32" stroke={W} strokeWidth="3.4" strokeLinecap="round" opacity="0.8" />
      <path d="M30 86h40v8H30Z" fill={W} />
    </>
  ),
  atomium: (
    <>
      <path d="M50 50V10M50 50L20 30M50 50l30-20M50 50L20 70M50 50l30 20M50 50v38M50 10L20 30v40l30 18 30-18V30Z" stroke={T} strokeWidth="5" fill="none" strokeLinejoin="round" />
      {[[50, 50, 13], [50, 11, 10], [20, 30, 10], [80, 30, 10], [20, 70, 10], [80, 70, 10], [50, 86, 11]].map(([x, y, r]) => (
        <g key={`${x}${y}`}>
          <circle cx={x} cy={y} r={r} fill={W} />
          <path d={`M${x} ${y! - r!}a${r} ${r} 0 0 1 0 ${r! * 2} ${r! * 1.3} ${r! * 1.3} 0 0 0 0 ${-r! * 2}Z`} fill={S} />
        </g>
      ))}
    </>
  ),
  burj: (
    <>
      {line("M50 20V0", W, 3)}
      <path d="M46 16h8v78h-8ZM39 34h22v60H39ZM32 54h36v40H32ZM24 72h52v22H24Z" fill={W} />
      <path d="M50 16h4v18h7v20h7v18h8v22H50Z" fill={S} />
      <path d="M44 42v48M56 42v48M37 62v28M63 62v28M30 78v12M70 78v12" stroke={T} strokeWidth="2.6" strokeLinecap="round" />
    </>
  ),
  pearl: (
    <>
      {line("M50 16V0", W, 3.4)}
      <path d="M44 20h4v74h-4ZM52 20h4v74h-4Z" fill={W} />
      {line("M44 66L24 94M56 66l20 28", W, 5)}
      <circle cx="50" cy="18" r="6" fill={R} />
      <circle cx="50" cy="36" r="11" fill={R} />
      <circle cx="50" cy="68" r="16" fill={R} />
      <path d="M50 52a16 16 0 0 1 0 32 21 21 0 0 0 0-32ZM50 25a11 11 0 0 1 0 22 14 14 0 0 0 0-22Z" fill={P} opacity="0.75" />
      <path d="M34 68h32M39 36h22" stroke={W} strokeWidth="3" />
    </>
  ),
  petronas: (
    <>
      <path d="M30 56h40v7H30Z" fill={G} />
      {[24, 76].map((x) => (
        <g key={x}>
          {line(`M${x} 18V2`, W, 3)}
          <path d={`M${x - 14} 94V44l4-4V28l6-6 4-10 4 10 6 6v12l4 4v50Z`} fill={W} />
          <path d={`M${x} 12l4 10 6 6v12l4 4v50H${x}Z`} fill={S} />
          <path d={`M${x - 14} 52h28M${x - 14} 62h28M${x - 14} 72h28M${x - 14} 82h28M${x - 10} 40h20M${x - 10} 32h20`} stroke={T} strokeWidth="2.6" />
        </g>
      ))}
    </>
  ),
  marina: (
    <>
      {[10, 40, 70].map((x) => (
        <g key={x}>
          <path d={`M${x} 32h20v60h-20Z`} fill={W} />
          <path d={`M${x + 11} 32h9v60h-9Z`} fill={S} />
          <path d={`M${x} 44h20M${x} 56h20M${x} 68h20M${x} 80h20`} stroke={T} strokeWidth="2.6" />
        </g>
      ))}
      <path d="M-2 20c26-9 78-9 104-4l-10 17H6Z" fill={O} />
      <path d="M-2 20c26-9 78-9 104-4l-3 5C74 16 26 16 1 25Z" fill={G} />
      <path d="M22 14a5 5 0 1 0 .1 0ZM46 10a5 5 0 1 0 .1 0ZM70 10a5 5 0 1 0 .1 0Z" fill={L} />
      {water(90)}
    </>
  ),
  spaceneedle: needle(null, O),
  cntower: needle(<circle cx="50" cy="12" r="5.5" fill={R} />, S),
  skytower: needle(<circle cx="50" cy="12" r="5.5" fill={L} />, R),
  arch: (
    <>
      <path d="M12 12h76v82H64V58a14 15 0 0 0-28 0v36H12Z" fill={W} />
      <path d="M50 12h38v82H64V58c0-8-6-15-14-15Z" fill={T} />
      <path d="M8 8h84v8H8ZM10 28h80v5H10Z" fill={G} />
      <path d="M18 40h11v14H18ZM71 40h11v14H71ZM18 66h11v18H18ZM71 66h11v18H71Z" fill={O} opacity="0.8" />
    </>
  ),
  fountain: (
    <>
      {both(
        <>
          {line("M50 14C38 8 28 18 28 36M50 14c-6 4-8 12-8 22", S, 4.6)}
          {line("M32 48C20 46 14 56 12 74", S, 4.6)}
        </>,
      )}
      <circle cx="50" cy="12" r="5" fill={G} />
      <path d="M46 16h8v70h-8Z" fill={W} />
      <path d="M24 38h52c-2 10-12 14-26 14S26 48 24 38Z" fill={W} />
      <path d="M50 38h26c-2 10-12 14-26 14Z" fill={T} />
      <path d="M2 74h96l-6 20H8Z" fill={W} />
      <path d="M50 74h48l-6 20H50Z" fill={T} />
      <path d="M6 70q11-7 22 0t22 0 22 0 22 0v7H6Z" fill={S} />
    </>
  ),
  brandenburg: (
    <>
      <path d="M36 8c4-4 8-2 9 2 2-5 8-5 10 0 1-4 5-6 9-2l-3 14H39Z" fill={L} />
      {line("M50 10V0", G, 3)}
      <path d="M24 22h52v10H24Z" fill={W} />
      <path d="M4 32h92v14H4Z" fill={W} />
      <path d="M50 22h26v10h20v14H50Z" fill={T} />
      <path d="M4 44h92v5H4Z" fill={G} />
      {[8, 24, 40, 55, 71, 87].map((x) => (
        <g key={x}>
          <path d={`M${x - 3} 49h11v41H${x - 3}Z`} fill={W} />
          <path d={`M${x + 3} 49h5v41h-5Z`} fill={T} />
        </g>
      ))}
      <path d="M2 88h96v6H2Z" fill={W} />
    </>
  ),
  mermaid: (
    <>
      <path d="M14 90c0-20 16-30 36-30s38 10 38 30Z" fill={T} />
      <path d="M50 60c20 0 38 10 38 30H58c6-12 2-22-8-30Z" fill={N} opacity="0.4" />
      <path d="M44 58c14-2 28 4 32 14 2 6 8 8 14 6-2 8-10 12-18 8-12-6-26-4-34-12-4-6 0-14 6-16Z" fill={L} />
      <path d="M40 34c8-4 16 0 16 10v18H40c-6-8-6-22 0-28Z" fill="#ffdcb2" />
      {line("M54 40l12 14-6 6", "#ffdcb2", 6)}
      <circle cx="48" cy="20" r="11" fill="#ffdcb2" />
      <path d="M36 44C28 28 34 6 50 7c12 0 15 11 11 18-6 0-11-3-13-7-2 8-4 16-3 27Z" fill={O} />
      {water()}
    </>
  ),
  warriors: (
    <>
      {[[20, 0], [80, 0], [50, 6]].map(([x, y]) => (
        <g key={x} transform={`translate(${x! - 50} ${y})`}>
          <path d="M32 90V56c0-10 8-16 18-16s18 6 18 16v34Z" fill={O} />
          <path d="M50 40c10 0 18 6 18 16v34H54c4-18 4-36-4-50Z" fill={B} />
          <path d="M36 54h28v5H36ZM36 64h28v5H36ZM36 74h28v5H36Z" fill={G} />
          <circle cx="50" cy="28" r="12" fill="#ffc88e" />
          <path d="M38 26c0-16 24-16 24 0-6-4-18-4-24 0Z" fill={B} />
          <circle cx="55" cy="9" r="5" fill={B} />
          <path d="M45 28h2.6M53 28h2.6M46 35h8" stroke={D} strokeWidth="2.6" strokeLinecap="round" />
        </g>
      ))}
    </>
  ),
  liberty: (
    <>
      <path d="M30 80h40v14H30Z" fill={W} />
      <path d="M50 80h20v14H50Z" fill={T} />
      <path d="M36 80c0-18 2-32 6-40h16c6 10 8 24 8 40Z" fill={L} />
      <path d="M50 40h8c6 10 8 24 8 40H52c4-14 4-28-2-40Z" fill={M} />
      {line("M56 42L72 22", L, 8)}
      <path d="M69 12h9l-2 11h-5Z" fill={G} />
      <path d="M73.5-4c6 7 6 15 0 16-6-1-6-9 0-16Z" fill={O} />
      <path d="M30 46h14v18H30Z" fill={G} transform="rotate(-12 37 55)" />
      <circle cx="49" cy="30" r="9" fill={L} />
      <path d="M38 24l-7-7 9 3-3-10 7 7 1-10 4 9 5-8v10l8-5-5 8 8 2-9 3c-6-5-12-6-18-2Z" fill={G} />
    </>
  ),
  rushmore: (
    <>
      <path d="M-4 94C0 50 10 26 24 18c18-10 48-10 60 2 14 14 18 44 20 74Z" fill={T} />
      <path d="M60 14c10 0 18 2 24 6 14 14 18 44 20 74H76c4-32 0-58-16-80Z" fill={N} opacity="0.3" />
      {[[18, 44], [40, 36], [62, 38], [84, 46]].map(([x, y], i) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d="M-11-6c0-14 22-14 22 0v14c0 10-5 16-11 16S-11 18-11 8Z" fill={W} />
          <path d="M-11-4c0-16 22-16 22 0-6-5-16-5-22 0Z" fill={S} />
          <path d="M-6 1h4M2 1h4M0 2v6M-4 14h8" stroke={N} strokeWidth="2.6" strokeLinecap="round" />
          {i === 2 && <path d="M-7 9q7-4 14 0l-2 3h-10Z" fill={S} />}
          {i === 3 && <path d="M-10 8c0 20 20 20 20 0-4 6-16 6-20 0Z" fill={S} />}
        </g>
      ))}
      <path d="M-4 94q26-16 54-8t54-2v10Z" fill={M} />
    </>
  ),
  hollywood: (
    <>
      <path d="M-6 94C10 40 30 40 46 50c14-18 40-18 60 44Z" fill={L} />
      <path d="M46 50c14-18 40-18 60 44H64c2-18-4-32-18-44Z" fill={M} />
      <text x="50" y="50" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="800" fontSize="15.5" fill={D} opacity="0.35" transform="translate(1.2 2.2)">
        HOLLYWOOD
      </text>
      <text x="50" y="50" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="800" fontSize="15.5" fill={W}>
        HOLLYWOOD
      </text>
      <path d="M20 78a5 6 0 1 0 .1 0ZM34 84a5 6 0 1 0 .1 0ZM76 76a5 6 0 1 0 .1 0Z" fill={M} />
    </>
  ),
  stlouis: (
    <>
      <path d="M8 94C10-14 90-14 92 94h-9C80 10 20 10 17 94Z" fill={W} />
      <path d="M50 13c22 0 40 26 42 81h-9C80 30 66 14 50 20Z" fill={S} />
      <path d="M26 94V70h10V58h12v36ZM52 94V64h12v8h10v22Z" fill={T} opacity="0.75" />
    </>
  ),
  christ: (
    <>
      <path d="M-4 96C20 92 34 70 50 70s30 22 54 26Z" fill={L} />
      <path d="M50 70c16 0 30 22 54 26H60c2-10-2-20-10-26Z" fill={M} />
      <path d="M42 66h16v10H42Z" fill={T} />
      <path d="M40 24h20l-3 44H43Z" fill={W} />
      <path d="M8 24c12-3 72-3 84 0v7c-12 2-22 4-30 8H38c-8-4-18-6-30-8Z" fill={W} />
      <path d="M50 22c18 0 34 0 42 2v7c-12 2-22 4-30 8l-5 29h-7Z" fill={T} />
      <circle cx="50" cy="13" r="8" fill={W} />
      <path d="M50 5a8 8 0 0 1 0 16 11 11 0 0 0 0-16Z" fill={T} />
    </>
  ),
  moai: (
    <>
      <path d="M-4 90q54-12 108 0v6H-4Z" fill={L} />
      {[[20, 34, 0.86], [80, 36, 0.82], [50, 6, 1.12]].map(([x, y, z]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${z})`}>
          <path d="M-16 0h32l4 18-3 42 4 14h-42l4-14-3-42Z" fill={T} />
          <path d="M2 0h14l4 18-3 42 4 14H4c6-24 4-50-2-74Z" fill={N} opacity="0.35" />
          <path d="M-17 14h34v7h-34Z" fill={W} />
          <path d="M-5 20H5l4 22H-9Z" fill={W} />
          <path d="M-14 24h8v5h-8ZM6 24h8v5H6ZM-9 50H9v5H-9Z" fill={D} />
        </g>
      ))}
    </>
  ),
  louvre: (
    <>
      <path d="M-4 50h108v34H-4Z" fill={G} />
      <path d="M-4 44h108v7H-4ZM36 34h28v12H36Z" fill={W} />
      <path d={panes(2, 58, 8, 1, 13, 0, 6, 14)} fill={O} />
      <path d="M50 22L92 94H8Z" fill={S} />
      <path d="M50 22l42 72H50Z" fill={T} />
      <path d="M50 22L8 94M50 22l42 72M36 46l28 48M22 70l14 24M64 46L36 94M78 70L64 94M36 46h28M22 70h56" stroke={W} strokeWidth="3" strokeLinejoin="round" />
      <path d="M44 80h12v14H44Z" fill={N} />
    </>
  ),
  canalhouses: (
    <>
      {[[2, 34, R], [26, 24, G], [50, 32, L], [74, 20, P]].map(([x, y, c]) => (
        <g key={x as number}>
          <path d={`M${x} ${(y as number) + 14}h4v-7h4v-7h12v7h4v7h${-4 + 4}v${80 - (y as number)}H${x}Z`} fill={c as string} />
          <path d={panes((x as number) + 4, (y as number) + 20, 2, 3, 10, 15, 6, 9)} fill={W} />
          <path d={`M${(x as number) + 9} ${(y as number) + 5}h6v8h-6Z`} fill={W} />
        </g>
      ))}
      {water()}
    </>
  ),
  registan: mosque(S, N, G),
  opera: (
    <>
      <path d="M2 78C2 52 14 34 34 24c0 20-4 38-2 54Z" fill={W} />
      <path d="M26 78c-2-34 12-58 38-70-2 26-8 48-4 70Z" fill={W} />
      <path d="M36 78c0-30 8-52 28-70-2 26-8 48-4 70Z" fill={T} />
      <path d="M56 78c-2-26 8-42 30-50-2 20-6 34-2 50Z" fill={W} />
      <path d="M64 78c0-22 6-38 22-50-2 20-6 34-2 50Z" fill={T} />
      <path d="M82 78c0-14 6-22 16-26-2 10-2 18 0 26Z" fill={W} />
      <path d="M-2 76h104v13H-2Z" fill={O} />
      {water()}
    </>
  ),
  palace: (
    <>
      <path d="M0 44h100v50H0Z" fill={W} />
      <path d="M50 44h50v50H50Z" fill={T} />
      <path d="M-2 36h104v9H-2Z" fill={N} />
      <path d="M32 30h36v64H32Z" fill={W} />
      <path d="M50 30h18v64H50Z" fill={T} />
      <path d="M50 14l22 17H28Z" fill={G} />
      {line("M50 15V2", O, 3)}
      <path d="M50 2l14 4-14 5Z" fill={R} />
      <path d={panes(5, 52, 2, 2, 13, 19, 7, 11) + panes(75, 52, 2, 2, 13, 19, 7, 11)} fill={O} />
      <path d="M38 40h6v42h-6ZM56 40h6v42h-6Z" fill={G} />
      <path d="M45 94V72a5 5 0 0 1 10 0v22Z" fill={O} />
    </>
  ),
  pagoda: (
    <>
      <path d="M36 6h28l12 16c-16 6-36 6-52 0Z" fill={O} />
      <path d="M30 22h40v14H30Z" fill={R} />
      <path d="M-4 48c10-2 18-8 22-14h64c4 6 12 12 22 14-30 8-78 8-108 0Z" fill={O} />
      <path d="M50 34h32c4 6 12 12 22 14-16 4-34 6-54 6Z" fill={B} opacity="0.5" />
      <path d="M36 6h28l3 4H33ZM18 34h64l3 4H15Z" fill={G} />
      <path d="M10 52h80v32H10Z" fill={W} />
      <path d="M14 52h7v32h-7ZM32 52h7v32h-7ZM61 52h7v32h-7ZM79 52h7v32h-7Z" fill={R} />
      <path d="M43 62h14v22H43Z" fill={R} />
      <path d="M2 84h96v10H2Z" fill={T} />
    </>
  ),
  hobbit: (
    <>
      <path d="M-6 94C-2 40 24 18 50 18s52 22 56 76Z" fill={L} />
      <path d="M50 18c26 0 52 22 56 76H70c4-34-2-58-20-76Z" fill={M} />
      <path d="M70 16h9v18h-9Z" fill={B} />
      <circle cx="50" cy="66" r="25" fill={B} />
      <circle cx="50" cy="66" r="20" fill={G} />
      <path d="M50 46a20 20 0 0 1 0 40Z" fill={O} />
      <circle cx="50" cy="66" r="3.6" fill={W} />
      <circle cx="12" cy="72" r="8" fill={B} />
      <circle cx="12" cy="72" r="5.5" fill={W} />
      <circle cx="88" cy="72" r="8" fill={B} />
      <circle cx="88" cy="72" r="5.5" fill={W} />
      <path d="M40 90h20l6 6H34Z" fill={G} />
    </>
  ),
  stmichel: (
    <>
      <path d="M50 0l7 30H43Z" fill={G} />
      <path d="M34 28h32v22H34Z" fill={W} />
      <path d="M50 28h16v22H50Z" fill={T} />
      <path d="M22 48h56v16H22Z" fill={W} />
      <path d="M50 48h28v16H50Z" fill={T} />
      <path d="M8 88c0-14 8-24 20-26h44c12 2 20 12 20 26Z" fill={B} />
      <path d="M14 74l8-8 8 8v14H14ZM34 70l8-8 8 8v18H34ZM54 72l8-8 8 8v16H54ZM72 76l7-7 7 7v12H72Z" fill={W} />
      <path d="M12 75l10-10 10 10ZM32 71l10-10 10 10ZM52 73l10-10 10 10ZM70 77l9-9 9 9Z" fill={R} />
      <path d={panes(27, 53, 5, 1, 10, 0, 5, 8)} fill={O} />
      {water()}
    </>
  ),
  sagrada: (
    <>
      {spire(16, 30, 10, G, O)}
      {spire(84, 30, 10, G, O)}
      {spire(33, 14, 11, G, O)}
      {spire(67, 14, 11, G, O)}
      {spire(50, 2, 12, W, T)}
      <path d="M10 70h80v24H10Z" fill={O} />
      <path d="M50 66l16 28H34Z" fill={W} />
      <path d="M50 74l9 20H41Z" fill={D} />
      <path d="M18 94V80a5 6 0 0 1 10 0v14ZM72 94V80a5 6 0 0 1 10 0v14Z" fill={D} />
    </>
  ),
  hallgrims: (
    <>
      {line("M50 8V-4M46 1h8", G, 3)}
      <path d="M44 10h12v84H44ZM36 26h28v68H36ZM28 42h44v52H28ZM20 56h60v38H20ZM12 68h76v26H12ZM4 80h92v14H4Z" fill={W} />
      <path d="M50 10h6v16h8v16h8v14h8v12h8v12h8v14H50Z" fill={T} />
      <path d="M36 28v66M28 44v50M20 58v36M12 70v24M64 28v66M72 44v50M80 58v36M88 70v24" stroke={S} strokeWidth="2.4" />
      <path d="M44 94V76a6 7 0 0 1 12 0v18Z" fill={O} />
      <path d="M46 26h8v14h-8Z" fill={S} />
    </>
  ),
  cliffhouse: (
    <>
      <path d="M16 94c4-24-2-34 8-50h50c12 14 8 30 14 50Z" fill={O} />
      <path d="M50 44h24c12 14 8 30 14 50H60c4-18 0-34-10-50Z" fill={B} />
      <path d="M-4 94c4-14 6-22 14-24 10 4 8 14 12 24ZM82 94c2-10 2-18 10-20 8 4 10 12 12 20Z" fill={B} />
      <path d="M26 26h20v20H26ZM44 18h28v28H44Z" fill={W} />
      <path d="M58 18h14v28H58Z" fill={T} />
      <path d="M22 27l14-11 14 11ZM40 19L58 3l18 16Z" fill={R} />
      <path d="M31 32h5v7h-5ZM50 26h6v8h-6ZM62 26h6v8h-6Z" fill={O} />
      <path d="M20 46c14 5 44 5 58 0-2 8-10 6-14 5-6 4-12 0-18 2-8 1-22 3-26-7Z" fill={L} />
      {line("M34 60c-2 10 2 18-2 28M54 58c2 10-2 20 2 30", G, 3.4, { opacity: 0.7 })}
    </>
  ),
  basil: (
    <>
      <path d="M8 74h84v20H8Z" fill={R} />
      <path d="M44 24l6-22 6 22 5 34H39Z" fill={L} />
      <path d="M50 2l6 22 5 34H50Z" fill={M} />
      {onion(15, 42, 11, S, W, R)}
      {onion(85, 42, 11, G, R, R)}
      {onion(31, 32, 12, G, L, W)}
      {onion(69, 32, 12, R, W, W)}
      <path d="M38 58h24v36H38Z" fill={W} />
      <path d="M44 94V76a6 7 0 0 1 12 0v18Z" fill={O} />
      <path d="M38 58h24v6H38ZM8 74h30v5H8ZM62 74h30v5H62Z" fill={G} />
    </>
  ),
  hagia: mosque(O, B),
  rockchurch: (
    <>
      <path d="M-6 94C0 60 8 44 22 40h56c14 4 22 20 28 54Z" fill={O} />
      <path d="M50 40h28c14 4 22 20 28 54H72c0-24-8-42-22-54Z" fill={B} />
      <path d="M22 26h56v62H22Z" fill={D} opacity="0.55" />
      <path d="M38 22h24v14h14v20H62v32H38V56H24V36h14Z" fill={R} />
      <path d="M50 22h12v14h14v20H62v32H50Z" fill={B} opacity="0.55" />
      <path d="M44 30h12v12h12v8H56v20H44V50H32v-8h12Z" fill={G} />
      <path d="M45 88V76h10v12Z" fill={D} />
    </>
  ),
  aqueduct: (
    <>
      <path d="M-4 18h108v8H-4Z" fill={W} />
      <path d={`M-4 26h108v18H-4Z`} fill={G} />
      <path d={Array.from({ length: 9 }, (_, i) => `M${-1 + i * 12} 44v-7a4 4.5 0 0 1 8 0v7Z`).join("")} fill={D} opacity="0.6" />
      <path d="M-4 44h108v50H86V74a11 12 0 0 0-24 0v20H38V74a11 12 0 0 0-24 0v20H-4Z" fill={G} />
      <path d="M86 94V74a11 12 0 0 0-24 0v20h5V76a7 8 0 0 1 14 0v18ZM38 94V74a11 12 0 0 0-24 0v20h5V76a7 8 0 0 1 14 0v18Z" fill={O} />
      <path d="M-4 44h108v5H-4Z" fill={O} />
      {water()}
    </>
  ),
  arched: (
    <>
      <path d="M-4 34h22v58H-4ZM82 34h22v58H82Z" fill={T} />
      <path d="M8 34h10v58H8ZM94 34h10v58H94Z" fill={N} opacity="0.35" />
      <path d="M-7 35L7 20l14 15ZM79 35l14-15 14 15Z" fill={R} />
      <path d="M4 46h7v10H4ZM89 46h7v10h-7Z" fill={O} />
      <path d="M12 92V62L50 38l38 24v30h-6C80 62 66 52 50 52S20 62 18 92Z" fill={G} />
      <path d="M50 38l38 24v30h-6C80 62 66 52 50 52Z" fill={O} />
      {line("M12 62L50 38l38 24", W, 5.5)}
      {water()}
    </>
  ),
  shops: stoneBridge(
    <>
      <path d="M8 36h84v24H8Z" fill={O} />
      <path d="M10 28h26v30H10ZM64 28h26v30H64Z" fill={P} />
      <path d="M34 20h32v38H34Z" fill={W} />
      <path d="M50 20h16v38H50Z" fill={T} />
      <path d="M6 29l17-12 17 12ZM60 29l17-12 17 12ZM30 21L50 5l20 16Z" fill={R} />
      <path d="M43 34a7 8 0 0 1 14 0v16H43Z" fill={O} />
      <path d={panes(15, 35, 2, 1, 10, 0, 6, 8) + panes(69, 35, 2, 1, 10, 0, 6, 8)} fill={D} />
    </>,
  ),
  covered: (
    <>
      <path d="M66 18h20v74H66Z" fill={W} />
      <path d="M76 18h10v74H76Z" fill={T} />
      <path d="M60 20L76-2l16 22Z" fill={R} />
      <path d="M72 30h8v10h-8Z" fill={O} />
      <path d="M-4 54h76v18H-4Z" fill={G} />
      <path d="M-6 55L4 40h64l8 15Z" fill={B} />
      <path d="M4 58v14M18 58v14M32 58v14M46 58v14M60 58v14" stroke={B} strokeWidth="4" />
      <path d="M8 72h7v22H8ZM34 72h7v22h-7ZM58 72h7v22h-7Z" fill={B} />
      <path d="M-4 70h78v5H-4Z" fill={R} />
      {water(90)}
    </>
  ),
  statues: stoneBridge(
    <>
      <path d="M70 6h18v54H70Z" fill={W} />
      <path d="M79 6h9v54h-9Z" fill={T} />
      <path d="M66 8L79-10 92 8Z" fill={N} />
      <path d="M75 20h7v10h-7Z" fill={O} />
      {[16, 36, 56].map((x) => (
        <path key={x} d={`M${x - 5} 60l2-16h6l2 16ZM${x} 31a5 5 0 1 0 .1 0Z`} fill={W} />
      ))}
    </>,
  ),
  towerbridge: (
    <>
      {line("M-4 52C10 56 18 44 24 30M104 52C90 56 82 44 76 30", S, 5)}
      <path d="M24 34h52v7H24ZM24 26h52v5H24Z" fill={S} />
      {both(
        <>
          <path d="M18 24h18v68H18Z" fill={W} />
          <path d="M27 24h9v68h-9Z" fill={T} />
          <path d="M15 25L27 4l12 21Z" fill={N} />
          <path d="M15 14h5v12h-5ZM34 14h5v12h-5Z" fill={W} />
          <path d="M23 44h8v11h-8ZM23 74h8v11h-8Z" fill={O} />
        </>,
      )}
      <path d="M-4 60h108v8H-4Z" fill={R} />
      <path d="M-4 60h108v3H-4Z" fill={W} />
      {water()}
    </>
  ),
  colosseum: (
    <>
      <path d="M-2 38C6 22 30 18 50 18c10 0 18 1 26 3l2 12 22 9v42C94 98 6 98-2 84Z" fill={G} />
      <path d="M50 18c10 0 18 1 26 3l2 12 22 9v42c-6 10-28 11-50 11 12-24 12-52 0-77Z" fill={O} />
      <path d="M-2 38C6 26 30 23 50 23c9 0 17 1 25 3l1-5c-8-2-16-3-26-3C30 18 6 22-2 38Z" fill={W} />
      <path d={[[8, 46], [21, 42], [35, 40], [50, 39], [65, 40]].map(([x, y]) => `M${x! - 4} ${y! + 12}V${y}a4 5 0 0 1 8 0v12Z`).join("") + [[8, 67], [21, 64], [35, 62], [50, 61], [65, 62], [79, 64], [92, 67]].map(([x, y]) => `M${x! - 4} ${y! + 20}V${y}a4 5 0 0 1 8 0v20Z`).join("")} fill={D} />
    </>
  ),
  petra: (
    <>
      <path d="M-90 96V-10C-50-22-20 14 50 2s110-28 140-6v100Z" fill={O} />
      <path d="M-90 96V-10C-50-22-20 10 20 4c-8 22-2 60-8 92ZM190 96V-4C160-24 120-2 84 2c6 26 0 62 8 94Z" fill={B} />
      {line("M-60 0c-4 30 6 60-2 96M-26 6c8 30-2 60 4 90M126 2c-6 30 4 60-2 94M160-4c8 30-2 66 4 98", O, 5, { opacity: 0.6 })}
      <path d="M24 90V26h52v64Z" fill={P} />
      <path d="M50 26h26v64H50Z" fill={R} opacity="0.45" />
      <path d="M20 48h60v7H20ZM18 88h64v7H18Z" fill={W} />
      <path d="M42 26c0-10 16-10 16 0v20H42ZM24 28l9-8 9 8v18H24ZM58 28l9-8 9 8v18H58Z" fill={W} />
      <path d="M28 55h5v33h-5ZM38 55h5v33h-5ZM57 55h5v33h-5ZM67 55h5v33h-5Z" fill={W} />
      <path d="M46 88V66h8v22Z" fill={D} />
    </>
  ),
  columns: (
    <>
      <path d="M8 18h46v9H8Z" fill={W} />
      {[[12, 27], [28, 27], [44, 27], [64, 46], [82, 62]].map(([x, y]) => (
        <g key={x}>
          <path d={`M${x} ${y}h10v${92 - y!}H${x}Z`} fill={W} />
          <path d={`M${x! + 6} ${y}h4v${92 - y!}h-4Z`} fill={T} />
          <path d={`M${x! - 2} ${y}h14v5H${x! - 2}Z`} fill={G} />
        </g>
      ))}
      <path d="M0 88h100v6H0Z" fill={W} />
      <path d="M70 90l14-8 8 8Z" fill={T} />
    </>
  ),
  mayan: stepPyramid(G, O),
  aztec: stepPyramid(O, B),
  jungle: (
    <>
      {stepPyramid(W, T)}
      <path d="M-8 94c0-18 8-24 14-22 2-10 14-10 16-2 6 0 8 10 6 24ZM72 94c-2-14 2-24 8-24 2-8 14-8 16 2 8-2 12 6 12 22Z" fill={L} />
    </>
  ),
  machu: (
    <>
      <path d="M44 94C50 50 60 8 72 6c10 0 18 30 30 60 30-4 60 12 88 28H44Z" fill={M} />
      <path d="M72 6c10 0 18 30 30 60 6 10 8 18 10 28H80c2-34 0-64-8-88Z" fill={D} opacity="0.35" />
      <path d="M-90 94c20-10 40-18 62-22 14-18 34-30 48-30 10 2 18 10 26 24l20 28Z" fill={L} />
      <path d="M-50 82H64M-20 72h73M-4 62h48" stroke={M} strokeWidth="4" strokeLinecap="round" />
      <path d="M12 54h14v12H12ZM32 62h16v12H32ZM8 74h18v12H8ZM40 80h18v12H40Z" fill={W} />
      <path d="M9 55l10-8 10 8ZM29 63l11-8 11 8Z" fill={G} />
      <path d="M17 58h4v8h-4ZM38 66h4v8h-4ZM14 78h5v8h-5ZM47 84h4v8h-4Z" fill={D} />
    </>
  ),
  table: (
    <>
      <path d="M-6 94L20 40h62l24 54Z" fill={N} />
      <path d="M50 40h32l24 54H62c4-20 0-38-12-54Z" fill={D} opacity="0.35" />
      <path d="M30 52l-8 40M46 52l-2 40M62 52l6 40" stroke={S} strokeWidth="3.4" strokeLinecap="round" opacity="0.7" />
      <path d="M12 42c0-9 12-10 16-4 4-8 18-8 22 0 5-8 18-7 20 1 6-5 18-3 18 5 0 7-10 6-12 4-4 6-14 5-18 1-6 6-16 5-20 0-8 4-26 3-26-7Z" fill={W} />
      <path d="M-90 94q140-26 280 0Z" fill={L} />
    </>
  ),
  fuji: (
    <>
      <circle cx="78" cy="22" r="14" fill={R} />
      <path d="M-10 94C16 78 32 36 40 24h20c8 12 24 54 50 70Z" fill={N} />
      <path d="M50 24h10c8 12 24 54 50 70H66c0-26-4-50-16-70Z" fill={D} opacity="0.3" />
      <path d="M40 24h20c4 6 8 16 12 26-5 4-8-3-12-3-3 8-7 8-10 0-4 8-8 7-10 1-3 4-8 6-12 2 4-10 8-20 12-26Z" fill={W} />
      <path d="M0 90a7 7 0 0 1 12-6 8 8 0 0 1 14 2 7 7 0 0 1 4 10H0ZM72 94a7 7 0 0 1 10-8 8 8 0 0 1 14 0 6 6 0 0 1 8 8Z" fill={P} />
    </>
  ),
  sugarloaf: (
    <>
      <path d="M30 90C36 40 46 12 58 12s26 34 32 78Z" fill={L} />
      <path d="M58 12c12 0 26 34 32 78H66c6-32 2-58-8-78Z" fill={M} />
      <path d="M-6 90c4-26 12-38 22-38s18 14 24 38Z" fill={M} />
      {line("M18 50L56 14", W, 3)}
      <path d="M30 40h16v11H30Z" fill={R} />
      <path d="M33 43h4v4h-4ZM39 43h4v4h-4Z" fill={W} />
      <path d="M82 90q10-10 22 0Z" fill={L} />
      {water()}
    </>
  ),
  village: (
    <>
      <path d="M-6 92C0 60 20 30 48 26s46 18 58 66Z" fill={B} />
      {[[10, 60, R], [27, 56, G], [44, 58, P], [61, 56, S], [22, 38, O], [40, 34, W], [57, 38, L], [77, 62, G]].map(([x, y, c]) => (
        <g key={`${x}${y}`}>
          <path d={`M${x} ${y}h16v24h-16Z`} fill={c as string} />
          <path d={`M${(x as number) - 2} ${y}l10-7 10 7Z`} fill={c === R ? O : R} />
          <path d={panes((x as number) + 3, (y as number) + 5, 2, 1, 6, 0, 4, 6)} fill={D} />
        </g>
      ))}
      {water(84)}
    </>
  ),
  lake: (
    <>
      <path d="M-90 80l30-34 18 18 24-34 20 30L22 30l22 34 20-46 32 44 26-26 22 24 18-18 28 38Z" fill={T} />
      <path d="M22 30l9 14-6 5-4-5-6 4ZM64 18l12 17-7 5-6-6-6 6Z" fill={W} />
      {water(74)}
      <ellipse cx="52" cy="82" rx="34" ry="9" fill={L} />
      <path d="M42 58h30v24H42Z" fill={W} />
      <path d="M58 58h14v24H58Z" fill={T} />
      <path d="M38 59l8-9h22l8 9Z" fill={R} />
      <path d="M36 40h13v42H36Z" fill={W} />
      <path d="M34 41L42.5 16 51 41Z" fill={R} />
      <path d="M40 48h5v8h-5ZM56 66h6v9h-6Z" fill={O} />
      <path d="M22 82a7 8 0 1 1 14 0ZM72 82a7 8 0 1 1 14 0Z" fill={M} />
    </>
  ),
  fjord: (
    <>
      <path d="M-90 88V30l26-22 24 26 32-16C6 18 14 34 22 44c10 12 18 22 22 44Z" fill={L} />
      <path d="M190 88V20l-24 16-26-34-32 6C92 10 84 28 76 42 66 56 58 66 56 88Z" fill={M} />
      <path d="M-90 30l26-22 24 26 32-16C6 18 14 34 22 44l-8 4-6-6-6 6-10-6-14 4-16-10-16 12-20-14ZM190 20l-24 16-26-34-32 6C92 10 84 28 76 42l8 6 6-7 8 6 10-6 18 8 14-16 22 18 28-12Z" fill={W} />
      {line("M84 50c-2 14 2 24-2 36", W, 5)}
      {water(82)}
      <path d="M34 78h34l-5 10H39Z" fill={W} />
      <path d="M42 70h16v8H42Z" fill={R} />
      <path d="M49 62h5v8h-5Z" fill={G} />
    </>
  ),
  falls: (
    <>
      <path d="M-90 94V8C-60 0-34 26-8 22 10 14 26 16 36 14v80Z" fill={M} />
      <path d="M190 94V4C160-2 134 28 108 24 92 14 76 16 64 14v80Z" fill={M} />
      <path d="M-90 8C-60 0-34 26-8 22 10 14 26 16 36 14c0 8-8 10-14 8-8 6-20 2-30 8-24 6-50-18-82-8ZM190 4C160-2 134 28 108 24 92 14 76 16 64 14c0 8 8 10 14 8 8 6 20 4 30 8 24 6 50-18 82-10Z" fill={L} />
      <path d="M34 14h32v74H34Z" fill={W} />
      <path d="M41 18v62M50 24v60M59 18v62" stroke={S} strokeWidth="5" strokeLinecap="round" />
      {water(84)}
      <path d="M22 88a9 9 0 0 1 14-9 10 10 0 0 1 16-2 10 10 0 0 1 15 2 9 9 0 0 1 12 9Z" fill={W} />
    </>
  ),
  halong: (
    <>
      {stacks(T, S, true)}
      <path d="M36 84h26l-5 9H41Z" fill={B} />
      <path d="M48 52c10 6 14 18 12 30H48ZM46 58c-8 6-10 14-9 24h9Z" fill={R} />
    </>
  ),
  apostles: stacks(G, O, false),
  saltflat: (
    <>
      <circle cx="50" cy="46" r="22" fill={G} />
      <path d="M-90 50h280v46H-90Z" fill={S} />
      <path d="M28 50h44c0 14-10 24-22 24S28 64 28 50Z" fill={G} opacity="0.7" />
      <path d={`M-90 66${"l14-8 14 8".repeat(10)}M-90 84${"l14-8 14 8".repeat(10)}${Array.from({ length: 10 }, (_, i) => `M${-76 + i * 28} 58v-8M${-62 + i * 28} 66v18`).join("")}`} stroke={W} strokeWidth="3" fill="none" strokeLinejoin="round" />
    </>
  ),
  causeway: (
    <>
      {[[8, 74], [24, 66], [40, 54], [56, 40], [72, 50], [88, 64], [16, 86], [32, 78], [48, 68], [64, 62], [80, 74], [96, 82]].map(([x, y]) => (
        <g key={`${x}${y}`}>
          <path d={`M${x! - 10} ${y}l5-6h10l5 6V94h-20Z`} fill={T} />
          <path d={`M${x} ${y! + 6}h5l5-6V94h-10Z`} fill={N} opacity="0.35" />
          <path d={`M${x! - 10} ${y}l5-6h10l5 6-5 6h-10Z`} fill={W} />
        </g>
      ))}
      {water(90)}
    </>
  ),
  cliffs: (
    <>
      <path d="M36 94V34c22-8 46-10 70-6l86-16v82Z" fill={B} />
      <path d="M86 27c8-.5 14 0 20 1l86-16v82H84c4-20-2-46 2-67Z" fill={O} />
      <path d="M12 94V54c10-4 20-6 28-4v44Z" fill={O} />
      <path d="M36 34c22-8 46-10 70-6l86-16v12l-86 16c-24-6-48-2-66 4-6 2-6-8-4-10ZM10 54c10-6 22-8 30-6v8c-10-2-18 0-26 4-6 2-6-4-4-6Z" fill={L} />
      <path d="M46 52h40M44 66h48M46 80h42M18 70h16M18 82h18M104 50l60-10M106 66h62M102 80h70" stroke={G} strokeWidth="3" strokeLinecap="round" opacity="0.65" />
      <path d="M74 14h8v18h-8Z" fill={W} />
      {water(86)}
    </>
  ),
  baobabs: (
    <>
      <circle cx="50" cy="50" r="20" fill={O} />
      {[[20, 0.92, 8], [80, 1.08, -6]].map(([x, z, y]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${z})`}>
          <path d="M-9 92c-4-24-4-46 0-58h18c4 12 4 34 0 58Z" fill={G} />
          <path d="M2 34h7c4 12 4 34 0 58H1c4-20 4-40 1-58Z" fill={B} opacity="0.6" />
          {line("M-6 36L-20 20M-2 34l-6-20M3 34l8-20M7 36l14-14", G, 5)}
          <path d="M-32 20c0-10 14-10 16-4 0-10 14-12 18-4 2-8 16-6 16 2 8-4 16 0 14 8-20 6-44 6-64-2Z" fill={L} />
        </g>
      ))}
      <path d="M-90 92q140-10 280 0v8H-90Z" fill={O} />
    </>
  ),
  uluru: (
    <>
      <path d="M-4 90C0 62 10 46 26 42c14-6 36-6 50 0 16 4 24 22 28 48Z" fill={O} />
      <path d="M56 38c8 0 14 2 20 4 16 4 24 22 28 48H72c4-20 0-38-16-52Z" fill={R} opacity="0.55" />
      {line("M22 52c-4 10-4 22-6 34M38 48c-2 12 0 26-2 38M54 47c2 12 0 26 2 38M72 52c4 10 2 22 6 32", B, 3.6, { opacity: 0.75 })}
      <path d="M-90 92q140-12 280 0v8H-90Z" fill={G} />
      <path d="M6 92a7 7 0 0 1 14 0ZM80 92a8 8 0 0 1 16 0Z" fill={L} />
    </>
  ),
  sigiriya: (
    <>
      <path d="M22 92c-4-30 0-54 6-66h44c8 14 10 38 6 66Z" fill={O} />
      <path d="M50 26h22c8 14 10 38 6 66H58c6-24 4-48-8-66Z" fill={B} />
      <path d="M24 32c0-12 10-10 12-14 4-8 14-6 16-2 6-6 14 0 14 4 8 0 12 6 10 12-16 6-36 6-52 0Z" fill={L} />
      {line("M44 92c0-12 10-14 10-24s-8-10-6-20", W, 4)}
      <path d="M-8 94c0-20 12-26 20-20 8-6 18 0 18 10 4 0 4 6 4 10ZM66 94c0-8 4-12 10-12 4-10 16-10 20-2 8 0 12 6 12 14Z" fill={M} />
    </>
  ),
  chocohills: (
    <>
      {[[14, 44, 30], [84, 40, 32], [50, 22, 36]].map(([x, y, w]) => (
        <g key={x}>
          <path d={`M${x! - w!} 90C${x! - w! * 0.6} ${y! + 20} ${x! - w! * 0.3} ${y} ${x} ${y}S${x! + w! * 0.6} ${y! + 20} ${x! + w!} 90Z`} fill={O} />
          <path d={`M${x} ${y}C${x! + w! * 0.3} ${y} ${x! + w! * 0.6} ${y! + 20} ${x! + w!} 90H${x! + w! * 0.25}C${x! + w! * 0.4} ${y! + 40} ${x! + w! * 0.2} ${y! + 14} ${x} ${y}Z`} fill={B} />
        </g>
      ))}
      <path d="M-90 90q8-14 20-4 8-14 20-2 8-14 20-2 10-10 22 2c4-6 10-6 14 0 4-8 16-6 18 0 6-8 18-6 20 0 6-8 18-6 20 0 6-8 18-6 20 0 8-8 20-8 24 2q10-14 22-2 10-14 22 0 10-12 38 2v10H-90Z" fill={L} />
    </>
  ),
  canyon: (
    <>
      <path d="M-90 94V12h44l6 14h74l4 12-6 8 10 12-4 14 8 22Z" fill={O} />
      <path d="M190 94V30h-36l-6-12H70l-6 14 6 10-10 12 4 16-10 24Z" fill={R} />
      <path d="M-90 12h44l6 14h74l4 12H-90ZM-90 58H42l-4 14H-90Z" fill={G} />
      <path d="M190 30h-36l-6-12H70l-6 14h126ZM190 54H60l4 16h126Z" fill={O} />
      <path d="M46 94c-2-12-6-16-4-24h20c2 8-6 12-8 24Z" fill={S} />
      <path d="M6 26a6 8 0 0 1 12 0ZM84 18a6 8 0 0 1 12 0Z" fill={L} />
    </>
  ),
  abusimbel: (
    <>
      <path d="M-6 94L6 10h88l12 84Z" fill={O} />
      <path d="M50 10h44l12 84H50Z" fill={B} opacity="0.55" />
      <path d="M8 10h84v8H8Z" fill={G} />
      {[17, 36, 64, 83].map((x) => (
        <g key={x} transform={`translate(${x} 0)`}>
          <path d="M-7 26c0-8 14-8 14 0l3 14H-10Z" fill={W} />
          <path d="M-4 24h8v10a4 4 0 0 1-8 0Z" fill="#ffd9a0" />
          <path d="M-8 40H8v18H-8ZM-8 58h7v32h-7ZM1 58h7v32H1Z" fill={G} />
          <path d="M-6 16H6l2 6H-8Z" fill={G} />
        </g>
      ))}
      <path d="M45 94V66h10v28Z" fill={D} />
      <path d="M-20 90h140v6H-20Z" fill={G} />
    </>
  ),
  goldentemple: (
    <>
      <path d="M24 36h52v18H24Z" fill={G} />
      <path d="M50 36h26v18H50Z" fill={O} />
      <path d="M36 36c-4-12 10-14 14-24 4 10 18 12 14 24Z" fill={G} />
      <path d="M50 12c4 10 18 12 14 24H56c4-10 0-18-6-24Z" fill={O} />
      {both(<path d="M24 36c-2-8 5-9 7-15 2 6 9 7 7 15Z" fill={G} />)}
      <path d="M16 54h68v30H16Z" fill={W} />
      <path d="M50 54h34v30H50Z" fill={T} />
      <path d="M22 84V68a5 6 0 0 1 10 0v16ZM45 84V66a5 6 0 0 1 10 0v18ZM68 84V68a5 6 0 0 1 10 0v16Z" fill={O} />
      <path d="M12 54h76v5H12Z" fill={G} />
      {water(84)}
    </>
  ),
  angkor: (
    <>
      {[[14, 40, 9], [86, 40, 9], [32, 28, 10], [68, 28, 10], [50, 6, 13]].map(([x, y, w]) => (
        <g key={x}>
          <path d={`M${x! - w!} 90V${y! + 34}c0-14 ${w! * 0.7}-20 ${w}-34 ${w! * 0.3} 14 ${w} 20 ${w} 34V90Z`} fill={W} />
          <path d={`M${x} ${y}c${w! * 0.3} 14 ${w} 20 ${w} 34V90h${-w! * 0.7}V${y! + 34}c0-14-${w! * 0.1}-24-${w! * 0.3}-34Z`} fill={T} />
          <path d={`M${x! - w!} ${y! + 32}h${w! * 2}M${x! - w! * 0.85} ${y! + 23}h${w! * 1.7}M${x! - w! * 0.5} ${y! + 14}h${w}`} stroke={G} strokeWidth="2.8" strokeLinecap="round" />
        </g>
      ))}
      <path d="M-2 74h104v16H-2Z" fill={O} />
      <path d="M44 90V78h12v12Z" fill={D} />
      <path d="M-2 72h104v5H-2Z" fill={G} />
      {water(90)}
    </>
  ),
  stupa: stupa(T, S),
  goldstupa: stupa(G, O),
  watarun: stupa(W, S),
  zayed: mosque(W, S),
  hassan: mosque(L, M),
  badshahi: mosque(W, T, R),
};
type Own = keyof typeof OWN;
type Picture = Own | KnownName;
/** What lies behind and under the sight. */
export type Ground = "city" | "sea" | "sand" | "green";

const SIGHT: Record<string, [Picture, Ground]> = {
  "Eiffel Tower": ["eiffel", "city"], "Leaning Tower of Pisa": ["pisa", "green"], "Belém Tower": ["belem", "sea"], "Big Ben": ["bigben", "city"], Atomium: ["atomium", "city"], "Kinderdijk windmills": ["mill", "green"], "Burj Khalifa": ["burj", "city"], "Oriental Pearl Tower": ["pearl", "city"], "Petronas Towers": ["petronas", "city"], "Marina Bay Sands": ["marina", "sea"], "Space Needle": ["spaceneedle", "city"], "CN Tower": ["cntower", "city"], "Sky Tower": ["skytower", "city"],
  "Arc de Triomphe": ["arch", "city"], "Trevi Fountain": ["fountain", "city"], "Brandenburg Gate": ["brandenburg", "city"], "Manneken Pis": ["fountain", "city"], "The Little Mermaid statue": ["mermaid", "sea"], "Terracotta Army": ["warriors", "sand"], "Statue of Liberty": ["liberty", "sea"], "Mount Rushmore": ["rushmore", "green"], "Hollywood Sign": ["hollywood", "green"], "Gateway Arch": ["stlouis", "city"], "Christ the Redeemer": ["christ", "green"], "Moai of Easter Island": ["moai", "sea"],
  "Louvre Museum": ["louvre", "city"], "Moulin Rouge": ["mill", "city"], "Prado Museum": ["temple", "city"], "Anne Frank House": ["canalhouses", "sea"], "Vasa Museum": ["ship", "sea"], "Hermitage Museum": ["palace", "city"], Registan: ["registan", "sand"], "Sydney Opera House": ["opera", "sea"],
  "Palace of Versailles": ["palace", "green"], "Park Güell": ["chameleon", "green"], Alhambra: ["castle", "green"], "Pena Palace": ["castle", "green"], "Buckingham Palace": ["palace", "city"], "Neuschwanstein Castle": ["castle", "green"], "Zwinger Palace": ["palace", "city"], "Schönbrunn Palace": ["palace", "green"], "Fisherman's Bastion": ["castle", "city"], "Wawel Castle": ["castle", "city"], "Bran Castle": ["castle", "green"], "Taj Mahal": ["taj", "green"], "Forbidden City": ["pagoda", "city"], "Gyeongbokgung Palace": ["pagoda", "green"], "Château Frontenac": ["castle", "city"], "Hobbiton movie set": ["hobbit", "green"],
  "Mont-Saint-Michel": ["stmichel", "sea"], "Sistine Chapel": ["church", "city"], "Sagrada Família": ["sagrada", "city"], Hallgrímskirkja: ["hallgrims", "city"], "Meteora monasteries": ["cliffhouse", "green"], "Rila Monastery": ["church", "green"], "Saint Basil's Cathedral": ["basil", "city"], "Hagia Sophia": ["hagia", "city"], "Rock-hewn churches of Lalibela": ["rockchurch", "sand"],
  "Pont du Gard": ["aqueduct", "sea"], "Rialto Bridge": ["shops", "sea"], "Ponte Vecchio": ["shops", "sea"], "Tower Bridge": ["towerbridge", "sea"], "Chapel Bridge": ["covered", "sea"], "Charles Bridge": ["statues", "sea"], "Stari Most (the Old Bridge)": ["arched", "sea"], "Golden Gate Bridge": ["bridge", "sea"],
  Colosseum: ["colosseum", "city"], Pompeii: ["volcano", "sand"], Stonehenge: ["stones", "green"], Acropolis: ["temple", "green"], Ephesus: ["columns", "green"], "Pyramids of Giza": ["pyramid", "sand"], Petra: ["petra", "sand"], Persepolis: ["columns", "sand"], "Ruins of Carthage": ["columns", "sea"], "Chichén Itzá": ["mayan", "green"], Teotihuacan: ["aztec", "sand"], Tikal: ["jungle", "green"], "Machu Picchu": ["machu", "green"],
  "Mount Etna": ["volcano", "green"], "Table Mountain": ["table", "green"], "Mount Kilimanjaro": ["peak", "green"], "Mount Fuji": ["fuji", "green"], "Sugarloaf Mountain": ["sugarloaf", "sea"], "Perito Moreno Glacier": ["iceberg", "sea"],
  "Cinque Terre": ["village", "sea"], Hallstatt: ["lake", "sea"], Geirangerfjord: ["fjord", "sea"], "Plitvice Lakes": ["falls", "sea"], "Lake Bled": ["lake", "sea"], "Ha Long Bay": ["halong", "sea"], "Salar de Uyuni": ["saltflat", "sea"], "Angel Falls": ["falls", "sea"], "Galápagos Islands": ["turtle", "sea"], "Great Barrier Reef": ["goldfish", "sea"], "Milford Sound": ["fjord", "sea"],
  "Giant's Causeway": ["causeway", "sea"], "Cliffs of Moher": ["cliffs", "sea"], "Avenue of the Baobabs": ["baobabs", "sand"], "Sigiriya rock fortress": ["sigiriya", "green"], "Chocolate Hills": ["chocohills", "green"], "Grand Canyon": ["canyon", "sand"], Uluru: ["uluru", "sand"], "Twelve Apostles": ["apostles", "sea"],
  "Abu Simbel temples": ["abusimbel", "sand"], "Sheikh Zayed Grand Mosque": ["zayed", "city"], "Hassan II Mosque": ["hassan", "sea"], "Golden Temple": ["goldentemple", "sea"], "Badshahi Mosque": ["badshahi", "city"], "Tiger's Nest monastery": ["cliffhouse", "green"], "Fushimi Inari Shrine": ["torii", "green"], "Itsukushima Shrine": ["torii", "sea"], "Angkor Wat": ["angkor", "sea"], "Wat Arun": ["watarun", "sea"], Borobudur: ["stupa", "green"], "Shwedagon Pagoda": ["goldstupa", "city"],
};

export const sightOf = (landmark: Landmark): [Picture, Ground] => SIGHT[landmark.name] ?? ["globe", "green"];

export type { Picture };

export function Sight({ of, className }: { of: Picture; className?: string }) {
  if (!(of in OWN)) return <Known of={of as KnownName} className={className} />;
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden>
      {OWN[of as Own]}
    </svg>
  );
}
