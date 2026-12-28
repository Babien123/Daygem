import { type ReactNode, useId } from "react";
import { type Drawing, rounded, Sticker } from "@/games/pairs/toys";
import toys from "@/games/pairs/toys.module.css";
import type { Item, Shape } from "./logic";
import s from "./LastOrders.module.css";

/** Light, deep and edge for each guest colour (COLOURS in logic.ts). */
const PAINT: Record<string, readonly [string, string, string]> = {
  "#ff7a66": ["#ffa08c", "#e33a2a", "#8a1a12"],
  "#5fb2ff": ["#94d0ff", "#2673e8", "#113b98"],
  "#9ee05a": ["#c8f478", "#56a81a", "#295c0a"],
  "#ffd04f": ["#ffe97a", "#f29c0a", "#8c4c04"],
  "#a98bff": ["#cbb2ff", "#6d3cdd", "#361693"],
  "#4fe0c0": ["#8af5dd", "#0fa287", "#04544a"],
};

const BODY: Record<Shape, string> = {
  circle: "M50 6 A44 44 0 1 1 49.9 6 Z",
  square: rounded([[8, 10], [92, 10], [92, 94], [8, 94]], 20),
  triangle: rounded([[50, -4], [104, 95], [-4, 95]], 21),
  hexagon: rounded([[50, 2], [93, 27], [93, 73], [50, 98], [7, 73], [7, 27]], 16),
  diamond: rounded([[50, -3], [103, 50], [50, 103], [-3, 50]], 20),
  star: rounded(Array.from({ length: 10 }, (_, i) => [50 + (i % 2 ? 29 : 55) * Math.sin((i * Math.PI) / 5), 54 - (i % 2 ? 29 : 55) * Math.cos((i * Math.PI) / 5)] as const), 11),
};

export type Mood = "idle" | "talk" | "happy" | "sad";

/** A guest: a plump, shiny shape with a face that shows how it is going. */
export function GuestFigure({ shape, colour, size, mood = "idle", className }: { shape: Shape; colour: string; size?: number; mood?: Mood; className?: string }) {
  const id = useId();
  const [light, deep, edge] = PAINT[colour] ?? [colour, colour, "#5c1a04"];
  const y = shape === "triangle" ? 62 : shape === "star" ? 53 : 48;
  const d = BODY[shape];
  return (
    <svg viewBox="-4 -4 108 114" width={size} height={size} className={`${toys.keeps} ${className ?? ""}`} aria-hidden style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={deep} stopOpacity="0" />
          <stop offset="0.95" stopColor={deep} />
        </linearGradient>
        <linearGradient id={`${id}r`} gradientUnits="userSpaceOnUse" x1="0" y1="2" x2="0" y2="98">
          <stop offset="0" stopColor={deep} stopOpacity="0" />
          <stop offset="0.5" stopColor={deep} stopOpacity="0.62" />
          <stop offset="1" style={{ stopColor: `color-mix(in srgb, ${edge} 50%, ${deep})` }} />
        </linearGradient>
        <clipPath id={`${id}c`}>
          <path d={d} />
        </clipPath>
      </defs>
      <g className={s.figure} data-mood={mood}>
        <path d={d} transform="translate(0 8)" fill={edge} />
        <path d={d} transform="translate(0 4)" fill={edge} />
        {/* Filled flat first: phones that force dark pages turn the light end of a gradient black. */}
        <path d={d} fill={light} />
        <path d={d} fill={`url(#${id}b)`} />
        <g clipPath={`url(#${id}c)`}>
          <ellipse cx="36" cy="16" rx="44" ry="24" transform="rotate(-18 36 16)" fill="#fff" opacity="0.26" />
          <path d={d} fill="none" stroke="#fff" strokeWidth="9" />
          <path d={d} fill="none" stroke={`url(#${id}r)`} strokeWidth="9" />
        </g>
        <ellipse cx="29" cy={y + 13} rx="6.5" ry="4" fill="#ff4d6d" opacity="0.5" />
        <ellipse cx="71" cy={y + 13} rx="6.5" ry="4" fill="#ff4d6d" opacity="0.5" />
        {mood === "happy" ? (
          <path d={`M31 ${y + 2} Q38 ${y - 9} 45 ${y + 2} M55 ${y + 2} Q62 ${y - 9} 69 ${y + 2}`} fill="none" stroke="#4a1230" strokeWidth="5" strokeLinecap="round" />
        ) : (
          <g className={s.eyes}>
            {[38, 62].map((x) => (
              <g key={x}>
                <ellipse cx={x} cy={y} rx="8.4" ry="9.6" fill="#fff" />
                <circle cx={x + 0.6} cy={y + (mood === "sad" ? 2.4 : 0.8)} r="5.4" fill="#4a1230" />
                <circle cx={x + 2.6} cy={y - 2} r="1.9" fill="#fff" />
              </g>
            ))}
            {mood === "sad" && <path d={`M28 ${y - 11} L43 ${y - 16} M72 ${y - 11} L57 ${y - 16}`} stroke="#4a1230" strokeWidth="4" strokeLinecap="round" />}
          </g>
        )}
        {mood === "talk" ? (
          <ellipse cx="50" cy={y + 19} rx="6.5" ry="6.5" fill="#7a1230" className={s.talk} />
        ) : mood === "happy" ? (
          <>
            <path d={`M34 ${y + 11} Q50 ${y + 15} 66 ${y + 11} Q64 ${y + 31} 50 ${y + 31} Q36 ${y + 31} 34 ${y + 11} Z`} fill="#7a1230" />
            <path d={`M41 ${y + 26} Q50 ${y + 18} 59 ${y + 26} Q55 ${y + 31} 50 ${y + 31} Q45 ${y + 31} 41 ${y + 26} Z`} fill="#ff6a86" />
          </>
        ) : (
          <path d={mood === "sad" ? `M41 ${y + 23} Q50 ${y + 14} 59 ${y + 23}` : `M42 ${y + 16} Q50 ${y + 22} 58 ${y + 16}`} fill="none" stroke="#4a1230" strokeWidth="4.6" strokeLinecap="round" />
        )}
        {mood === "sad" && <path d={`M74 ${y + 7} Q81 ${y + 17} 74 ${y + 20} Q67 ${y + 17} 74 ${y + 7} Z`} fill="#bfeaff" stroke="#3a9be0" strokeWidth="1.5" className={s.tear} />}
      </g>
    </svg>
  );
}

/** Two hands on the counter. Drawn apart from the guest, because they lie in front of the counter's edge. */
export function Hands({ colour, mood }: { colour: string; mood: Mood }) {
  const [light, deep, edge] = PAINT[colour] ?? [colour, colour, "#5c1a04"];
  return (
    <svg viewBox="0 0 100 24" className={s.hands} data-mood={mood} aria-hidden>
      {[9, 91].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="14.5" rx="10" ry="8" fill={edge} />
          <ellipse cx={x} cy="11" rx="10" ry="8" fill={deep} />
          <ellipse cx={x} cy="8.4" rx="7.2" ry="4.4" fill={light} />
        </g>
      ))}
    </svg>
  );
}

const line = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;
const shine = { ...line, stroke: "#fff", strokeWidth: 5, opacity: 0.75 } as const;
const steam = <path d="M34 21 Q27 14 34 7 M52 21 Q45 14 52 7" {...line} stroke="#ffb27a" strokeWidth="5" />;
const cup = (p: string, g: number) => (
  <>
    <ellipse cx="45" cy="85" rx="40" ry="8" fill={p} stroke={p} strokeWidth={g} />
    <path d="M74 42 H79 Q91 42 91 53 Q91 65 79 65 H72" {...line} stroke={p} strokeWidth={9 + g} />
    <path d="M13 32 H77 V50 Q77 80 53 80 H37 Q13 80 13 50 Z" fill={p} stroke={p} strokeWidth={g} strokeLinejoin="round" />
  </>
);

/** What the café serves. */
const DISHES: Record<Item, Drawing> = {
  coffee: {
    paint: ["#ff8a70", "#c92a18"],
    body: cup,
    top: (
      <>
        <ellipse cx="45" cy="33" rx="32" ry="8" fill="#ffd2bd" />
        <ellipse cx="45" cy="34" rx="26" ry="5.4" fill="#63300f" />
        <path d="M34 34 Q45 29 56 34 Q45 39 34 34 Z" fill="#dba56a" />
        <path d="M22 46 Q22 62 32 70" {...shine} />
        {steam}
      </>
    ),
  },
  tea: {
    paint: ["#7fe9b6", "#12935b"],
    body: cup,
    top: (
      <>
        <ellipse cx="45" cy="33" rx="32" ry="8" fill="#d6ffe9" />
        <ellipse cx="45" cy="34" rx="26" ry="5.4" fill="#e08a16" />
        <path d="M56 34 Q60 42 58 50" {...line} stroke="#fff" strokeWidth="3" />
        <path d="M49 50 H66 V66 L57.5 71 L49 66 Z" fill="#ffd64a" stroke="#a35c04" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M22 46 Q22 62 32 70" {...shine} />
        {steam}
      </>
    ),
  },
  juice: {
    paint: ["#ffc64a", "#f07208"],
    body: (p, g) => (
      <>
        <path d="M48 34 L57 6 L70 3" {...line} stroke={g ? p : "#ff4f86"} strokeWidth={7 + g} />
        <circle cx="76" cy="29" r="15" fill={g ? p : "#ffe27a"} stroke={g ? p : "#f58a10"} strokeWidth={g ? 5 + g : 5} />
        <path d="M18 26 H72 L66 88 Q65.5 94 60 94 H30 Q24.5 94 24 88 Z" fill={p} stroke={p} strokeWidth={g} strokeLinejoin="round" />
      </>
    ),
    top: (
      <>
        <path d="M76 18 V29 L85 36 M76 29 L67 36" {...line} stroke="#f58a10" strokeWidth="2.5" />
        <path d="M18 26 H72 L70.600 40 H19.400 Z" fill="#fff" opacity="0.5" />
        <path d="M30 50 L33 80" {...shine} strokeWidth={6} />
      </>
    ),
  },
  water: {
    paint: ["#a8e4ff", "#2187ea"],
    body: (p, g) => <path d="M19 10 H81 L74 88 Q73.5 94 68 94 H32 Q26.5 94 26 88 Z" fill={p} stroke={p} strokeWidth={g} strokeLinejoin="round" />,
    top: (
      <>
        <path d="M19 10 H81 L79 32 H21 Z" fill="#fff" opacity="0.62" />
        <rect x="34" y="34" width="19" height="19" rx="4" transform="rotate(-14 43 43)" fill="#fff" opacity="0.72" />
        <rect x="52" y="50" width="16" height="16" rx="4" transform="rotate(16 60 58)" fill="#fff" opacity="0.55" />
        <path d="M31 46 L34 80" {...shine} strokeWidth={6} />
      </>
    ),
  },
  cake: {
    paint: ["#ffa9ce", "#ee5a96"],
    body: (p, g) => (
      <>
        <circle cx="66" cy="18" r="10" fill={g ? p : "#e01f3d"} stroke={p} strokeWidth={g} />
        <path d="M8 46 Q8 42 12 40.5 L70 24 Q92 26 92 44 V82 Q92 88 86 88 H14 Q8 88 8 82 Z" fill={p} stroke={p} strokeWidth={g} strokeLinejoin="round" />
      </>
    ),
    top: (
      <>
        <path d="M8 52 H92 V82 Q92 88 86 88 H14 Q8 88 8 82 Z" fill="#ffdf9e" />
        <path d="M8 66 H92 V74 H8 Z" fill="#fff6e2" />
        <path d="M8 48 H92 V53 Q88 62 83 54 Q78 48 73 56 Q68 65 62 55 Q57 48 52 55 Q46 64 40 55 Q35 48 30 55 Q24 62 19 54 Q13 49 8 54 Z" fill="#ee5a96" />
        <path d="M66 9 Q68 3 75 2" {...line} stroke="#4d8f2a" strokeWidth="3.5" />
        <circle cx="62.5" cy="14.5" r="3" fill="#fff" opacity="0.85" />
      </>
    ),
  },
  cookie: {
    paint: ["#f7c67c", "#c4741f"],
    body: (p, g) => <circle cx="50" cy="50" r="42" fill={p} stroke={p} strokeWidth={g} />,
    top: (
      <>
        {[[32, 30, 7], [60, 25, 6], [73, 48, 7], [49, 50, 7.5], [28, 58, 6.5], [58, 73, 7], [38, 79, 4.5]].map(([x, y, r]) => (
          <g key={x}>
            <circle cx={x} cy={y} r={r} fill="#5a2a0c" />
            <circle cx={x! - 2} cy={y! - 2} r="2" fill="#a8683a" />
          </g>
        ))}
        <path d="M14 45 Q18 25 34 15" {...shine} opacity={0.55} />
      </>
    ),
  },
  icecream: {
    paint: ["#ffb4da", "#ec5b9e"],
    body: (p, g) => (
      <>
        <path d="M27 46 H73 L53 95 Q50 100 47 95 Z" fill={g ? p : "#eda34a"} stroke={p} strokeWidth={g} strokeLinejoin="round" />
        <path d="M20 40 Q20 6 50 6 Q80 6 80 40 Q80 50 72 48 Q66 58 58 49 Q50 60 42 49 Q34 58 28 48 Q20 50 20 40 Z" fill={p} stroke={p} strokeWidth={g} strokeLinejoin="round" />
      </>
    ),
    top: (
      <>
        <path d="M35 60 L58 76 M64 60 L42 77 M44 56 L62 68" {...line} stroke="#b86a14" strokeWidth="3" />
        <path d="M30 33 Q31 20 42 15" {...shine} strokeWidth={6} />
        <path d="M52 22 l5 3 M64 30 l1 6 M47 35 l5 -2 M61 17 l4 4" {...line} stroke="#fff27a" strokeWidth="4" />
      </>
    ),
  },
  sandwich: {
    paint: ["#ffd68a", "#dc8d2c"],
    body: (p, g) => (
      <>
        <path d="M12 38 Q10 14 32 14 H68 Q90 14 88 38 Z" fill={p} stroke={p} strokeWidth={g} strokeLinejoin="round" />
        <path d="M8 40 H92 V62 H8 Z" fill={g ? p : "#5cc93c"} stroke={p} strokeWidth={g} strokeLinejoin="round" />
        <path d="M12 64 H88 V74 Q88 86 76 86 H24 Q12 86 12 74 Z" fill={p} stroke={p} strokeWidth={g} strokeLinejoin="round" />
      </>
    ),
    top: (
      <>
        <path d="M6 38 H94 V45 Q88 54 82 46 Q76 40 70 47 Q64 55 58 47 Q52 40 46 47 Q40 55 34 47 Q28 40 22 47 Q14 54 6 45 Z" fill="#6fdc46" />
        <path d="M10 50 H90 V57 H10 Z" fill="#f0402f" />
        <path d="M8 57 H92 L78 57 L70 68 L60 57 Z" fill="#ffd23a" />
        <path d="M8 57 H92 V63 H8 Z" fill="#ffd23a" />
        <path d="M24 29 Q26 22 36 21" {...shine} />
        <path d="M46 22 h1 M58 26 h1 M70 23 h1" {...line} stroke="#fff3cf" strokeWidth="5" />
      </>
    ),
  },
  soup: {
    paint: ["#84c6ff", "#2060dc"],
    body: (p, g) => (
      <>
        <path d="M66 40 L86 12" {...line} stroke={g ? p : "#ffcf5a"} strokeWidth={8 + g} />
        <path d="M6 42 H94 Q94 80 64 86 V90 H36 V86 Q6 80 6 42 Z" fill={p} stroke={p} strokeWidth={g} strokeLinejoin="round" />
      </>
    ),
    top: (
      <>
        <ellipse cx="50" cy="42" rx="44" ry="10.5" fill="#d3ecff" />
        <ellipse cx="50" cy="43" rx="37" ry="7.5" fill="#ff8c2e" />
        <circle cx="38" cy="42" r="3.5" fill="#6fdc46" />
        <circle cx="54" cy="45" r="3" fill="#ffe27a" />
        <circle cx="66" cy="42" r="3" fill="#6fdc46" />
        <path d="M17 56 Q20 68 31 74" {...shine} />
        <path d="M32 27 Q25 20 32 13 M50 25 Q43 18 50 11" {...line} stroke="#ffb27a" strokeWidth="5" />
      </>
    ),
  },
};

export function ItemIcon({ item, size, className }: { item: Item; size?: number; className?: string }) {
  return (
    <svg viewBox="-6 -6 112 114" width={size} height={size} className={`${toys.keeps} ${className ?? ""}`} aria-hidden style={{ overflow: "visible" }}>
      <Sticker drawing={DISHES[item]} shadow="#6b2206" />
    </svg>
  );
}

/** Bottles and jars on the shelves: x, width, height, colour, shape. */
const SHELF: readonly (readonly [number, number, number, string, "bottle" | "jar" | "cups"])[][] = [
  [[16, 16, 38, "#e0532a", "bottle"], [38, 15, 44, "#f0962c", "bottle"], [60, 24, 26, "#d6782a", "jar"], [92, 15, 40, "#c23a2e", "bottle"], [292, 16, 42, "#f0a83c", "bottle"], [314, 24, 28, "#d6562a", "jar"], [346, 15, 38, "#e88a2c", "bottle"], [368, 16, 45, "#c8432c", "bottle"]],
  [[14, 26, 24, "#f0a83c", "cups"], [48, 16, 40, "#c8432c", "bottle"], [70, 24, 29, "#e88a2c", "jar"], [102, 15, 36, "#e0532a", "bottle"], [286, 24, 27, "#c23a2e", "jar"], [318, 15, 42, "#f0962c", "bottle"], [340, 16, 36, "#e0532a", "bottle"], [364, 26, 24, "#e88a2c", "cups"]],
];

/** The café behind the counter: panelled wall, shelves and a lamp over the guest. */
export function Cafe() {
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className={s.cafe} aria-hidden>
      <defs>
        <radialGradient id="lo-glow">
          <stop offset="0" stopColor="#ffc655" stopOpacity="0.95" />
          <stop offset="0.35" stopColor="#ffb84a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ff9a2a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="lo-shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffc634" />
          <stop offset="1" stopColor="#f07a12" />
        </linearGradient>
      </defs>
      <path d={Array.from({ length: 11 }, (_, i) => `M${20 + i * 36} 0 V300`).join(" ")} stroke="#8a2f07" strokeWidth="2" opacity="0.3" />
      {SHELF.map((things, row) => {
        const y = 86 + row * 74;
        return (
          <g key={row}>
            {things.map(([x, w, h, c, kind]) =>
              kind === "cups" ? (
                <g key={x} fill={c}>
                  <rect x={x} y={y - 12} width={w} height="12" rx="4" />
                  <rect x={x + 2} y={y - 24} width={w - 4} height="12" rx="4" opacity="0.8" />
                </g>
              ) : (
                <g key={x} fill={c}>
                  <rect x={x} y={y - h * (kind === "jar" ? 1 : 0.68)} width={w} height={h * (kind === "jar" ? 1 : 0.68)} rx="4" />
                  {kind === "bottle" ? <rect x={x + w * 0.3} y={y - h} width={w * 0.4} height={h * 0.5} rx="2" /> : <rect x={x - 1} y={y - h - 4} width={w + 2} height="6" rx="2" fill="#ffc86a" />}
                  <rect x={x + 3} y={y - h * 0.58} width="2.5" height={h * 0.42} rx="1.2" fill="#ffe2ae" opacity="0.6" />
                </g>
              ),
            )}
            <rect x="0" y={y} width="130" height="7" rx="2" fill="#e88a34" />
            <rect x="0" y={y + 7} width="130" height="5" fill="#7a2a08" opacity="0.6" />
            <rect x="270" y={y} width="130" height="7" rx="2" fill="#e88a34" />
            <rect x="270" y={y + 7} width="130" height="5" fill="#7a2a08" opacity="0.6" />
          </g>
        );
      })}
      <circle cx="200" cy="96" r="170" fill="url(#lo-glow)" />
      <path d="M200 -40 V22" stroke="#5c1f06" strokeWidth="4" />
      <path d="M166 50 Q168 20 200 20 Q232 20 234 50 Z" fill="url(#lo-shade)" />
      <path d="M176 44 Q180 28 196 26" fill="none" stroke="#fff3c4" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
      <ellipse cx="200" cy="50" rx="34" ry="6" fill="#fff6d0" />
    </svg>
  );
}
