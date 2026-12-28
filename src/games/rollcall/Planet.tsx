import type { ReactNode } from "react";

/**
 * Whoever answers the register is a planet, as on the cover: eight that look like the real ones and four made up, so
 * even a set of twelve has no two alike. Drawn in a 100 x 100 square; rings reach a little outside it.
 */
type Skin = { light: string; mid: string; deep: string; marks: ReactNode; behind?: ReactNode; front?: ReactNode };

const band = (y: number, h: number, fill: string, opacity = 1) => <rect key={`${y}${fill}`} x="8" y={y} width="84" height={h} fill={fill} opacity={opacity} />;
const crater = (x: number, y: number, r: number, dark: string, rim: string) => (
  <g key={`${x}${y}`}>
    <circle cx={x} cy={y} r={r} fill={dark} />
    <path d={`M${x - r} ${y}a${r} ${r} 0 0 0 ${2 * r} 0`} fill="none" stroke={rim} strokeWidth="2" strokeLinecap="round" />
  </g>
);

const SKINS: Skin[] = [
  // Mercury
  { light: "#f6b094", mid: "#e07e66", deep: "#a04656", marks: [crater(38, 60, 9, "#b95a55", "#ffc9ae"), crater(63, 40, 6, "#b95a55", "#ffc9ae"), crater(66, 68, 5, "#b95a55", "#ffc9ae"), crater(42, 30, 4, "#b95a55", "#ffc9ae")] },
  // Venus
  {
    light: "#ffc64e", mid: "#f0902a", deep: "#b0500f",
    marks: (
      <g fill="none" stroke="#ffe39a" strokeLinecap="round" opacity="0.75">
        <path d="M10 40c18-9 34 7 52-1 10-4 18-3 30 0" strokeWidth="6" />
        <path d="M14 58c14 7 30-5 44 1 12 4 20 2 30-2" strokeWidth="5" />
        <path d="M26 75c14-4 28 5 46-1" strokeWidth="4" />
      </g>
    ),
  },
  // Earth
  {
    light: "#6cc4ff", mid: "#2a7ae8", deep: "#143fa4",
    marks: (
      <>
        <path d="M14 34c10-14 24-18 32-13 6 6-2 11-7 14-2 5 4 8 1 14-4 8-12 7-15 1-3-7-8-8-11-16Z" fill="#4fdc8c" />
        <path d="M54 48c10-7 24-4 32 5 1 14-7 26-19 32-9-1-9-11-14-16-5-6-6-16 1-21Z" fill="#35bd74" />
        <path d="M58 20c6-3 14 0 17 6-6 5-17 2-17-6Z" fill="#4fdc8c" />
        <path d="M20 66c12-5 20 2 32-1M52 34c8-4 18 1 27-2" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.8" />
      </>
    ),
  },
  // Mars
  {
    light: "#ff8c5e", mid: "#e2452e", deep: "#961f28",
    marks: (
      <>
        <path d="M12 52c12-8 22 2 32-2 12-4 14-12 26-8 10 3 14 8 24 6-2 16-14 14-26 14-12 1-18 9-32 7-12-1-20-7-24-17Z" fill="#b52c2a" opacity="0.85" />
        <path d="M30 14c12 8 28 8 40 0l-6-8H36Z" fill="#fff" />
        {crater(60, 74, 5, "#b52c2a", "#ffb08c")}
      </>
    ),
  },
  // Jupiter
  {
    light: "#ffbe7e", mid: "#f2994f", deep: "#bb5526",
    marks: (
      <>
        {[band(20, 8, "#d66c34"), band(33, 5, "#ffe4bd"), band(43, 11, "#d66c34"), band(60, 5, "#ffe4bd"), band(71, 9, "#d66c34")]}
        <ellipse cx="64" cy="62" rx="12" ry="7.5" fill="#f04a34" />
        <ellipse cx="62" cy="60.5" rx="6" ry="3" fill="#ff9a7c" />
      </>
    ),
  },
  // Saturn
  {
    light: "#ffcb5a", mid: "#eda22e", deep: "#a86012",
    marks: [band(28, 6, "#ffe6a4", 0.8), band(42, 7, "#cf7c1e", 0.7), band(58, 5, "#ffe6a4", 0.7), band(70, 7, "#cf7c1e", 0.7)],
    behind: <path d="M-6 50a56 15 0 0 1 112 0" fill="none" stroke="#c9882c" strokeWidth="9" />,
    front: (
      <>
        <path d="M-6 50a56 15 0 0 0 112 0" fill="none" stroke="#ffd874" strokeWidth="9" />
        <path d="M-10 50a60 18 0 0 0 120 0" fill="none" stroke="#fff3c9" strokeWidth="2" />
      </>
    ),
  },
  // Uranus
  {
    light: "#5ce0dc", mid: "#1fa8bc", deep: "#0c6486",
    marks: [band(30, 9, "#a5f5ee", 0.45), band(52, 7, "#a5f5ee", 0.35), band(68, 10, "#0e7f9a", 0.6)],
    behind: <path d="M50-4a15 54 0 0 1 0 108" fill="none" stroke="#2f94b4" strokeWidth="3.5" />,
    front: <path d="M50-4a15 54 0 0 0 0 108" fill="none" stroke="#c4fbff" strokeWidth="3.5" />,
  },
  // Neptune
  {
    light: "#8ea4ff", mid: "#4460f4", deep: "#222ba4",
    marks: (
      <>
        <ellipse cx="60" cy="58" rx="13" ry="7.5" fill="#2c3cc4" />
        <g fill="none" stroke="#d3ddff" strokeLinecap="round">
          <path d="M48 47c8-4 18-4 26 0" strokeWidth="4" />
          <path d="M16 38c10-3 18-2 24 0" strokeWidth="4" />
          <path d="M24 72c12 4 22 3 32 1" strokeWidth="3.5" />
        </g>
      </>
    ),
  },
  // A sweet one
  {
    light: "#ff8cc4", mid: "#ea3c92", deep: "#971860",
    marks: <path d="M50 51c4-4 11-1 11 6 0 10-15 14-23 6-10-10-3-29 14-31 20-2 34 16 30 34-3 14-14 22-26 24M10 44c4-16 16-29 32-33" fill="none" stroke="#ffd0e7" strokeWidth="6.5" strokeLinecap="round" />,
  },
  // A mossy one
  {
    light: "#a6de58", mid: "#4fae34", deep: "#20702a",
    marks: (
      <>
        <circle cx="34" cy="38" r="9" fill="#dcf7a2" />
        <circle cx="62" cy="28" r="5.5" fill="#dcf7a2" />
        <circle cx="66" cy="54" r="11" fill="#2f8c30" />
        <circle cx="40" cy="68" r="7" fill="#2f8c30" />
        <circle cx="60" cy="80" r="5" fill="#dcf7a2" />
        <circle cx="16" cy="58" r="5" fill="#2f8c30" />
      </>
    ),
  },
  // One with a moon
  {
    light: "#dc9cff", mid: "#a146e6", deep: "#5f1a9a",
    marks: (
      <g fill="none" stroke="#f1d2ff" strokeLinecap="round">
        <path d="M2 46L52 4" strokeWidth="8" />
        <path d="M10 76L88 12" strokeWidth="5" />
        <path d="M34 98L104 40" strokeWidth="9" />
      </g>
    ),
    front: (
      <>
        <circle cx="92" cy="16" r="10" fill="#ffd34e" />
        <circle cx="95" cy="14" r="3" fill="#e8981c" />
      </>
    ),
  },
  // A frozen one
  {
    light: "#8edcff", mid: "#3f9ce8", deep: "#1c50ae",
    marks: (
      <>
        <path d="M6 34l18 6 10-9 14 10 13-11 14 9 20-7V0H6Z" fill="#fff" />
        <path d="M94 74l-16-6-9 8-13-8-12 9-14-8-20 8v30h84Z" fill="#c9ecff" />
        <path d="M34 48l8 8-4 8M62 46l-5 9 8 6" fill="none" stroke="#d6f1ff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
];
export const PLANETS = SKINS.length;

export function Planet({ kind, className }: { kind: number; className?: string }) {
  const p = SKINS[kind % PLANETS]!;
  const id = `rollcall-planet-${kind % PLANETS}`;
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden>
      <defs>
        <radialGradient id={id} cx="34%" cy="28%" r="82%">
          <stop offset="0" stopColor={p.light} />
          <stop offset="0.52" stopColor={p.mid} />
          <stop offset="1" stopColor={p.deep} />
        </radialGradient>
        <clipPath id={`${id}-c`}>
          <circle cx="50" cy="50" r="42" />
        </clipPath>
      </defs>
      <g transform={p.behind ? "rotate(-16 50 50)" : undefined}>{p.behind}</g>
      <circle cx="50" cy="50" r="42" fill={`url(#${id})`} />
      <g clipPath={`url(#${id}-c)`}>
        {p.marks}
        {/* Night falls on the side away from the sun. */}
        <path d="M92 26c4 40-30 66-72 54 8 14 26 24 46 20 26-6 42-34 26-74Z" fill={p.deep} opacity="0.5" />
      </g>
      <path d="M18 40a33 33 0 0 1 22-22" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity="0.8" />
      <circle cx="16.500" cy="51" r="3" fill="#fff" opacity="0.8" />
      {p.front ? <g transform={p.behind ? "rotate(-16 50 50)" : undefined}>{p.front}</g> : null}
    </svg>
  );
}

/** For the sets that are colours themselves (the rainbow, snooker, the Olympic rings): a glossy ball in that colour. */
export function Ball({ colour, className }: { colour: readonly [string, string]; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden>
      <circle cx="50" cy="50" r="42" fill={colour[0]} />
      <path d="M92 50A42 42 0 0 1 16 75c30 12 62-6 68-49 5 6 8 15 8 24Z" fill={colour[1]} />
      <ellipse cx="36" cy="30" rx="13" ry="8.5" fill="#fff" opacity="0.85" transform="rotate(-38 36 30)" />
      <circle cx="21" cy="50" r="3.4" fill="#fff" opacity="0.8" />
    </svg>
  );
}
