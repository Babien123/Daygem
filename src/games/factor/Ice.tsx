import { memo } from "react";
import s from "./Factor.module.css";

type Point = readonly [number, number];

/** Where the ice gives way: eight cracks from a point near the middle out to the edge, clockwise from the top left. */
const CRACKS: readonly (readonly Point[])[] = [
  [[124, 82], [107, 62], [113, 40], [92, 8]],
  [[124, 82], [139, 58], [131, 36], [158, 8]],
  [[124, 82], [152, 69], [174, 77], [220, 56]],
  [[124, 82], [148, 99], [177, 101], [220, 122]],
  [[124, 82], [133, 105], [125, 125], [146, 148]],
  [[124, 82], [103, 99], [99, 123], [76, 148]],
  [[124, 82], [95, 89], [63, 83], [20, 106]],
  [[124, 82], [100, 71], [67, 61], [20, 40]],
];
/** Spread them out: each new one opens on another side. */
const ORDER = [0, 4, 2, 6, 1, 5, 3, 7];
/** The rounded corner between two cracks, where there is one. */
const CORNERS: Record<number, string> = { 1: "L194 8A26 26 0 0 1 220 34", 3: "L220 122A26 26 0 0 1 194 148", 5: "L46 148A26 26 0 0 1 20 122", 7: "L20 34A26 26 0 0 1 46 8" };
const line = (p: readonly Point[]) => p.map(([x, y]) => `${x} ${y}`).join("L");

const SHARDS = CRACKS.map((c, i) => {
  const next = CRACKS[(i + 1) % CRACKS.length]!;
  const mid = [(c[3]![0] + next[3]![0]) / 2 - 124, (c[3]![1] + next[3]![1]) / 2 - 82] as const;
  return { d: `M${line(c)}${CORNERS[i] ?? ""}L${line([...next].reverse())}Z`, x: Math.round(mid[0] * 1.25), y: Math.round(mid[1] * 1.3), turn: i % 2 ? 62 : -54 };
});

const FACE = "M46 8H194A26 26 0 0 1 220 34V122A26 26 0 0 1 194 148H46A26 26 0 0 1 20 122V34A26 26 0 0 1 46 8Z";

function Face() {
  return (
    <>
      <path d={FACE} fill="url(#factor-ice)" />
      <path d="M20 96V34A26 26 0 0 1 46 8H132Z" fill="#fff" opacity=".2" />
      <path d="M150 8H168L92 148H68Z" fill="#fff" opacity=".13" />
      <path d={FACE} fill="none" stroke="#fff" strokeWidth="2.4" opacity=".7" />
    </>
  );
}

function Digits({ value }: { value: number }) {
  const size = value > 999 ? 64 : value > 99 ? 80 : 92;
  return (
    <text x="120" y={78 + size * 0.35} fontSize={size} textAnchor="middle" className={s.digits}>
      {value}
    </text>
  );
}

const Defs = () => (
  <defs>
    <linearGradient id="factor-ice" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#7fcdf2" />
      <stop offset=".45" stopColor="var(--hero-a)" />
      <stop offset="1" stopColor="var(--hero-b)" />
    </linearGradient>
  </defs>
);

/** The number, frozen in a block of ice. `cracks` of the eight have opened. */
export const IceBlock = memo(function IceBlock({ value, cracks }: { value: number; cracks: number }) {
  return (
    <svg viewBox="0 0 240 176" className={s.ice} aria-hidden focusable="false">
      <Defs />
      <path d={FACE} transform="translate(0 17)" fill="var(--hero-lo)" />
      <path d="M20 122V139A26 26 0 0 0 46 165H194A26 26 0 0 0 220 139V122A26 26 0 0 1 194 148H46A26 26 0 0 1 20 122Z" fill="var(--hero-hi)" />
      <Face />
      {ORDER.slice(0, cracks).map((i) => (
        <g key={i} fill="none" strokeLinejoin="round" strokeLinecap="round">
          <path d={`M${line(CRACKS[i]!)}`} pathLength={1} className={s.crack} stroke="var(--hero-lo)" strokeWidth="6.5" transform="translate(1.5 2.5)" />
          <path d={`M${line(CRACKS[i]!)}`} pathLength={1} className={s.crack} stroke="#fff" strokeWidth="3.4" />
        </g>
      ))}
      <g key={value} className={s.value}>
        <Digits value={value} />
      </g>
    </svg>
  );
});

/** The block as it bursts, with the last number still on the pieces. */
export const Shards = memo(function Shards({ value }: { value: number }) {
  return (
    <svg viewBox="0 0 240 176" className={`${s.ice} ${s.shards}`} aria-hidden focusable="false">
      <Defs />
      {SHARDS.map((p, i) => (
        <g key={i} className={s.shard} style={{ ["--x" as string]: `${p.x}px`, ["--y" as string]: `${p.y}px`, ["--turn" as string]: `${p.turn}deg` }}>
          <clipPath id={`factor-shard-${i}`}>
            <path d={p.d} />
          </clipPath>
          <path d={p.d} transform="translate(0 13)" fill="var(--hero-lo)" />
          <g clipPath={`url(#factor-shard-${i})`}>
            <Face />
            <Digits value={value} />
          </g>
          <path d={p.d} fill="none" stroke="#fff" strokeWidth="2.6" strokeLinejoin="round" />
        </g>
      ))}
    </svg>
  );
});
