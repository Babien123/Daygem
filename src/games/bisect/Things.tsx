import type { CSSProperties, ReactNode } from "react";
import { type HueId, paint } from "@/components/play/palette";
import type { Pt } from "./geometry";
import type { Round } from "./logic";
import s from "./Bisect.module.css";

/**
 * What the shapes of Bisect are made of: each one a thick toy in a colour of its own, with the windows, wheels,
 * eyes and strings that make it a car or a fish instead of a silhouette. The drawings use the same 100 x 100 box
 * as shapes.ts and are laid over the outline the round was made from, so a cut goes through everything.
 * Only colours here: the area you cut is the outline's, which no detail changes.
 */

const INK = "#5a2410";
const CREAM = "#fff2cf";
const GLASS = "#8fe4ff";

const LOOK: Record<string, { hue: HueId; art: ReactNode }> = {
  Guitar: {
    hue: "orange",
    art: (
      <>
        <path d="M34 72Q34 86 50 86Q66 86 66 72" fill="none" stroke="#a82f12" strokeWidth="2.6" opacity="0.4" />
        <path d="M47.5 11h5v42h-5z" fill="#7c2f16" />
        <path d="M44 2h12v12.5H44z" fill="#5c1f10" />
        <circle cx="50" cy="59" r="7.6" fill="#ffd27a" />
        <circle cx="50" cy="59" r="6" fill={INK} />
        <rect x="41" y="76" width="18" height="3.6" rx="1.4" fill="#5c1f10" />
        <g stroke={CREAM} strokeWidth="0.45">
          {[48.4, 49.5, 50.6, 51.7].map((x) => (
            <path key={x} d={`M${x} 6V77.5`} />
          ))}
        </g>
        <g stroke="#ffcf8a" strokeWidth="0.55" opacity="0.8">
          {[17, 21.5, 26, 30.5, 35, 39.5].map((y) => (
            <path key={y} d={`M47.5 ${y}h5`} />
          ))}
        </g>
        {[5, 9].flatMap((y) => [46.6, 53.4].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.1" fill="#ffd97a" />))}
        <path d="M36 66Q37.5 59 42 57Q38 52 39 46Q41 39.5 46 37.6" fill="none" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" opacity="0.75" />
      </>
    ),
  },
  "Grand piano": {
    hue: "ruby",
    art: (
      <>
        <path d="M16 20.5L25.5 19L80 44H15z" fill="#ff9db2" opacity="0.5" />
        <path d="M8 46h84" stroke="#7a0a2a" strokeWidth="1.4" opacity="0.6" />
        <rect x="11" y="49.4" width="78" height="6.4" rx="1" fill="#fffaf0" />
        <g fill="#4a0a22">
          {Array.from({ length: 13 }, (_, i) => i)
            .filter((i) => i % 7 !== 2 && i % 7 !== 6)
            .map((i) => (
              <rect key={i} x={15.3 + i * 5.6} y="49.4" width="2.7" height="3.8" />
            ))}
        </g>
        <g stroke="#e2b9b0" strokeWidth="0.45">
          {Array.from({ length: 13 }, (_, i) => (
            <path key={i} d={`M${16.6 + i * 5.6} 49.4v6.4`} />
          ))}
        </g>
        <path d="M42 80h12M12 81h5M83 81h5" stroke="#ffcf5e" strokeWidth="2.4" />
      </>
    ),
  },
  Car: {
    hue: "pink",
    art: (
      <>
        <path d="M31.5 46L40 34.6H50.5V46.4zM54 34.6H65L75 46.8L54 46.4z" fill={GLASS} stroke="#fff" strokeWidth="0.7" />
        <path d="M36.5 44L43 36.4M58 44.6L63.5 36.6" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
        <path d="M52.3 48V63M4 60.5H96" stroke="#8a0f50" strokeWidth="1" opacity="0.55" />
        <rect x="55.5" y="51.5" width="5.5" height="1.6" rx="0.8" fill={CREAM} />
        <ellipse cx="94" cy="52.4" rx="3.2" ry="2.4" fill="#fff3a8" />
        <ellipse cx="6.5" cy="55" rx="2" ry="2.6" fill="#ff5a3c" />
        {[25, 76].map((x) => (
          <g key={x}>
            <circle cx={x} cy="67" r="10" fill="#4a1238" />
            <circle cx={x} cy="67" r="5.6" fill="#ffe2f0" />
            <circle cx={x} cy="67" r="2.1" fill="#c42a78" />
          </g>
        ))}
      </>
    ),
  },
  Airplane: {
    hue: "ice",
    art: (
      <>
        <path d="M4 58.4L50 38.4V43L4 61zM96 58.4L50 38.4V43L96 61z" fill="#d9f5ff" opacity="0.7" />
        <path d="M4 57l9-4v8.6l-9 2.4zM96 57l-9-4v8.6l9 2.4z" fill="#ff7a4e" />
        <path d="M33 90.4l5-2.4v5.2l-5 1.8zM67 90.4l-5-2.4v5.2l5 1.8z" fill="#ff7a4e" />
        <ellipse cx="50" cy="50" rx="6" ry="44" fill="#e9faff" />
        <path d="M50 6Q56 28 56 50Q56 72 50 94Q53.4 72 53.4 50Q53.4 28 50 6z" fill="#86cdf0" opacity="0.8" />
        <path d="M46 17.5Q50 11 54 17.5L53 22.5Q50 20.4 47 22.5z" fill="#1c5fa8" />
        <g fill="#1c7ac0">
          {[30, 35, 40, 45, 50, 55, 60, 65, 70].map((y) => (
            <circle key={y} cx="50" cy={y} r="1.1" />
          ))}
        </g>
      </>
    ),
  },
  Sailboat: {
    hue: "ember",
    art: (
      <>
        <path d="M50.5 8V67H90V40z" fill="#fff6e0" />
        <path d="M48.5 15V67H16V44z" fill="#ffd257" />
        <path d="M50.5 29L63.6 29L70 40H50.5zM50.5 51H78L86 63H50.5z" fill="#ff7f92" />
        <path d="M48.5 34L39 34L32 46H48.5z" fill="#fff1bd" opacity="0.9" />
        <rect x="47.6" y="8" width="3.8" height="63" fill="#7a2d12" />
        <path d="M4 73.6H96" stroke="#fff2cf" strokeWidth="2.6" />
        {[32, 45, 58, 71].map((x) => (
          <circle key={x} cx={x} cy="79.4" r="2" fill={GLASS} stroke="#fff" strokeWidth="0.6" />
        ))}
      </>
    ),
  },
  Fish: {
    hue: "orange",
    art: (
      <>
        <path d="M12 56Q30 74 58 68Q74 63 79 51Q60 62 40 60Q24 60 12 56z" fill="#ffd98a" opacity="0.75" />
        <path d="M36 31Q31 50 37 69.4L45.5 70Q39 50 45 30.4zM57 32Q52 50 57.5 67.6L65 64.6Q60 50 64.6 35.6z" fill="#fff6e2" />
        <path d="M74 50L95 32L90 50L95 68z" fill="#d5381a" opacity="0.55" />
        <path d="M79 45L90 37M80 50H89M79 55L90 63M41 31L51 25" stroke="#ffd98a" strokeWidth="1.2" strokeLinecap="round" />
        <circle cx="22.5" cy="45" r="5" fill="#fff" />
        <circle cx="21.4" cy="45" r="2.8" fill={INK} />
        <circle cx="20.4" cy="43.9" r="0.9" fill="#fff" />
        <path d="M11.4 53.4Q15.5 56.6 19 54" fill="none" stroke={INK} strokeWidth="1.2" strokeLinecap="round" />
      </>
    ),
  },
  Rocket: {
    hue: "pink",
    art: (
      <>
        <path d="M50 4Q63 22 63 46Q63 70 50 88Q37 70 37 46Q37 22 50 4z" fill="#fff1f7" />
        <path d="M52 4Q63 24 63 46Q63 70 50 88Q57 68 57 46Q57 22 52 4z" fill="#f3a9cd" opacity="0.7" />
        <path d="M36 27H64L58 3H42z" fill="var(--c-a)" />
        <path d="M36 27.6H64" stroke="#fff" strokeWidth="1.2" />
        <circle cx="50" cy="42" r="7.6" fill="#c02a72" />
        <circle cx="50" cy="42" r="5.6" fill={GLASS} />
        <path d="M46.8 41.4Q47.6 38 51 37.6" fill="none" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M37 60H63M38 65H62" stroke="var(--c-a)" strokeWidth="2.4" />
        <path d="M43 82H57V91H43z" fill="#7a1a50" />
        <path d="M47 82v8M53 82v8" stroke="#ffb0d4" strokeWidth="0.8" />
      </>
    ),
  },
  House: {
    hue: "amber",
    art: (
      <>
        <rect x="16" y="47" width="68" height="47" fill="#ffe3a4" />
        <path d="M18 50h64v5H18z" fill="#c9780c" opacity="0.4" />
        <path d="M6 51L50 11L94 51z" fill="#e5463a" />
        <path d="M22 40h56M34 29h32" stroke="#ff8a78" strokeWidth="1.6" strokeDasharray="7 2" />
        <path d="M9 50.4H91" stroke="#ffd0bd" strokeWidth="1.8" />
        <path d="M63 17h11v20.4L63 27z" fill="#b05a2c" />
        <path d="M63 17h11v4H63z" fill="#ffd0a0" />
        <rect x="43" y="64" width="15" height="29" rx="1.6" fill="#a34a1c" />
        <circle cx="55" cy="79" r="1.2" fill="#ffd97a" />
        {[24, 64].map((x) => (
          <g key={x}>
            <rect x={x} y="60" width="13" height="13" rx="1.2" fill={GLASS} stroke="#fff" strokeWidth="1.5" />
            <path d={`M${x + 6.5} 60v13M${x} 66.5h13`} stroke="#fff" strokeWidth="1" />
          </g>
        ))}
        <circle cx="50" cy="38" r="5" fill={GLASS} stroke="#fff" strokeWidth="1.5" />
      </>
    ),
  },
  Tree: {
    hue: "green",
    art: (
      <>
        <rect x="43" y="63" width="14" height="33" fill="#a4561f" />
        <path d="M52 63h5v33h-5z" fill="#7c3a12" opacity="0.7" />
        <path d="M43 63h14v4H43z" fill="#4c2208" opacity="0.5" />
        <path d="M31 48Q29 40 37 38Q36 24 48 19" fill="none" stroke="#c6ffd9" strokeWidth="2.4" strokeLinecap="round" opacity="0.7" />
        <path d="M52 44Q58 46 63 42M27 58Q33 62 39 58M60 59Q67 63 74 57" fill="none" stroke="#04633f" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
        {[[42, 31], [60, 27], [31, 52], [71, 52], [52, 53], [60, 40]].map(([x, y]) => (
          <g key={`${x}-${y}`}>
            <circle cx={x} cy={y} r="3.3" fill="#ff4d55" />
            <circle cx={x! - 1} cy={y! - 1.1} r="1" fill="#ffc7c2" />
          </g>
        ))}
      </>
    ),
  },
  Mushroom: {
    hue: "ruby",
    art: (
      <>
        <path d="M37 49H63L68 92H32z" fill="#ffeac6" />
        <path d="M54 49H63L68 92H57z" fill="#e0a86e" opacity="0.6" />
        <path d="M37 50h26l.6 5q-13.6 4-27.2 0z" fill="#a8663a" opacity="0.6" />
        <path d="M6 45.6H94V51H6z" fill="#8f1236" opacity="0.6" />
        {[[50, 23, 7], [29, 33, 5.4], [71, 33, 5.4], [18, 43, 3.4], [82, 43, 3.4], [46, 39, 3.6], [59, 41, 2.6]].map(([x, y, r]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#fff4e4" />
        ))}
        <path d="M20 31Q28 20 42 16" fill="none" stroke="#ffc2cc" strokeWidth="2" strokeLinecap="round" />
      </>
    ),
  },
  Whale: {
    hue: "teal",
    art: (
      <>
        <path d="M7 61Q26 58 44 66Q60 72 76 62Q66 78 42 78Q16 78 7 61z" fill="#e3fffb" />
        <path d="M18 67Q24 70 28 75M28 66Q35 70 39 77M40 68Q46 72 50 76" fill="none" stroke="#5bc5c6" strokeWidth="1.1" strokeLinecap="round" />
        <circle cx="19" cy="52" r="3" fill="#08343c" />
        <circle cx="18" cy="51" r="1" fill="#fff" />
        <path d="M8 60Q13 60.6 17 58.6" fill="none" stroke="#08343c" strokeWidth="1.3" strokeLinecap="round" />
        <path d="M18 43Q34 35.4 52 39" fill="none" stroke="#e3fffb" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
        <path d="M80 48L94 36M82 51L94 54" stroke="#bdf6f2" strokeWidth="1.3" strokeLinecap="round" />
      </>
    ),
  },
  "Teddy bear": {
    hue: "amber",
    art: (
      <>
        {[37, 63].map((x) => (
          <circle key={x} cx={x} cy="17" r="3.4" fill="#ff9d8a" />
        ))}
        <ellipse cx="50" cy="66" rx="12.6" ry="14.6" fill="#ffe2ac" />
        <ellipse cx="50" cy="35" rx="7.6" ry="6.2" fill="#ffe9c0" />
        <circle cx="43.4" cy="27.4" r="1.9" fill={INK} />
        <circle cx="56.6" cy="27.4" r="1.9" fill={INK} />
        <circle cx="42.8" cy="26.8" r="0.65" fill="#fff" />
        <circle cx="56" cy="26.8" r="0.65" fill="#fff" />
        <ellipse cx="50" cy="32.4" rx="2.7" ry="1.9" fill={INK} />
        <path d="M46.4 36.4Q50 39.8 53.6 36.4" fill="none" stroke={INK} strokeWidth="1.1" strokeLinecap="round" />
        <path d="M50 46.4L41 42V51.4zM50 46.4L59 42V51.4z" fill="#ff4d68" />
        <circle cx="50" cy="46.6" r="2" fill="#c81a40" />
        <path d="M34 46Q31 50 31.6 55M66 46Q69 50 68.4 55" fill="none" stroke="#a04e06" strokeWidth="1.3" strokeLinecap="round" opacity="0.6" />
        {[38, 62].map((x) => (
          <ellipse key={x} cx={x} cy="87" rx="5" ry="3.9" fill="#ffd9a0" />
        ))}
      </>
    ),
  },
};

const line = (poly: readonly Pt[]) => poly.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(" ");
/** How thick the toy is, in board units, and in how many layers its side is drawn. */
const DEPTH = 3;
const LAYERS = 5;

/** The whole thing, or one piece of it: a thick slab with the drawing on its face. `id` keeps the clips of two pieces apart. */
export function Slab({ poly, round, id, className, style, children }: { poly: readonly Pt[]; round: Round; id: string; className?: string; style?: CSSProperties; children?: ReactNode }) {
  const look = LOOK[round.name];
  const points = line(poly);
  return (
    <g className={className} style={{ ...paint(look?.hue ?? "orange"), ...style }}>
      <defs>
        <linearGradient id={`${id}-face`} gradientUnits="userSpaceOnUse" x1="40" y1="8" x2="58" y2="92">
          <stop offset="0" stopColor="rgb(var(--c-t))" />
          <stop offset="0.36" stopColor="var(--c-a)" />
          <stop offset="1" stopColor="var(--c-b)" />
        </linearGradient>
        <clipPath id={`${id}-clip`}>
          <polygon points={points} />
        </clipPath>
      </defs>
      <polygon points={points} className={s.shade} transform={`translate(0 ${DEPTH + 3.4})`} />
      <g className={s.side}>
        {Array.from({ length: LAYERS }, (_, i) => (
          <polygon key={i} points={points} transform={`translate(0 ${((DEPTH * (LAYERS - i)) / LAYERS).toFixed(2)})`} />
        ))}
      </g>
      <polygon points={points} fill={`url(#${id}-face)`} />
      <g clipPath={`url(#${id}-clip)`}>
        <g transform={round.place}>{look?.art}</g>
        {/* The rim that catches the lamp: only its inner half shows. */}
        <polygon points={points} className={s.rim} />
      </g>
      {children}
    </g>
  );
}
