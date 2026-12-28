import type { ReactNode } from "react";
import type { ObjectId } from "./logic";

export const OBJECT_LABEL: Record<ObjectId, string> = {
  key: "key",
  mug: "mug",
  umbrella: "umbrella",
  book: "book",
  glasses: "glasses",
  clock: "clock",
  plant: "plant",
  candle: "candle",
  hat: "hat",
  apple: "apple",
  bell: "bell",
  fish: "fish",
};

interface Thing {
  /** Light above, deep below. */
  paint: readonly [string, string];
  /** The outline, filled and stroked with one paint: drawn once as the white edge, once as its shadow and once in colour. */
  body: (paint: string, grow: number) => ReactNode;
  /** What lies on top: pages, a face, a highlight. */
  top: ReactNode;
}

const line = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;
const shine = { ...line, stroke: "#fff", strokeWidth: 4.5, opacity: 0.8 } as const;

/** Every thing the light can leave behind, in a 100 x 100 box. Each has its own colour, so shape and colour both help. */
const THINGS: Record<ObjectId, Thing> = {
  key: {
    paint: ["#ffe05a", "#f08c06"],
    body: (p, g) => (
      <>
        <circle cx="29" cy="50" r="17" {...line} stroke={p} strokeWidth={13 + g} />
        <path d="M46 50 H90 M73 50 V66 M88 50 V63" {...line} stroke={p} strokeWidth={12 + g} />
      </>
    ),
    top: <path d="M17 42 A15 15 0 0 1 37 36 M50 47 H86" {...shine} />,
  },
  mug: {
    paint: ["#ff9d4e", "#e2470a"],
    body: (p, g) => (
      <>
        <path d="M68 40 H75 Q87 40 87 52 Q87 65 75 65 H68" {...line} stroke={p} strokeWidth={9 + g} />
        <path d="M17 26 H71 V70 Q71 86 55 86 H33 Q17 86 17 70 Z" fill={p} stroke={p} strokeWidth={g} strokeLinejoin="round" />
      </>
    ),
    top: (
      <>
        <ellipse cx="44" cy="27" rx="27" ry="7" fill="#ffd9b0" />
        <ellipse cx="44" cy="28" rx="21" ry="4.6" fill="#7c3410" />
        <path d="M27 42 V68" {...shine} />
      </>
    ),
  },
  umbrella: {
    paint: ["#74c2ff", "#1f62e4"],
    body: (p, g) => (
      <>
        <path d="M50 46 V79 Q50 91 39 91 Q29 91 29 81" {...line} stroke={p} strokeWidth={8 + g} />
        <path d="M7 50 Q12 12 50 10 Q88 12 93 50 Q82 41 71 50 Q60 41 50 50 Q40 41 29 50 Q18 41 7 50 Z" fill={p} stroke={p} strokeWidth={4 + g} strokeLinejoin="round" />
      </>
    ),
    top: (
      <>
        <path d="M50 11 Q31 24 29 48 M50 11 Q69 24 71 48 M50 11 V48" fill="none" stroke="#123f9e" strokeWidth="3" opacity="0.45" />
        <path d="M17 36 Q24 20 38 16" {...shine} />
      </>
    ),
  },
  book: {
    paint: ["#ff7f96", "#cf1745"],
    body: (p, g) => <path d="M20 12 H78 Q83 12 83 17 V83 Q83 88 78 88 H24 Q17 88 17 80 V20 Q17 12 24 12 Z" fill={p} stroke={p} strokeWidth={g} strokeLinejoin="round" />,
    top: (
      <>
        <path d="M24 74 H83 V84 H24 Q19 84 19 79 Q19 74 24 74 Z" fill="#fff4dc" />
        <path d="M28 79 H83" stroke="#d9a86a" strokeWidth="2" />
        <path d="M29 12 V74" stroke="#7d0a2a" strokeWidth="4" opacity="0.5" />
        <path d="M42 30 H70 M42 42 H62" {...line} stroke="#ffe27a" strokeWidth="6" />
      </>
    ),
  },
  glasses: {
    paint: ["#ff92cf", "#d3207f"],
    body: (p, g) => (
      <>
        <circle cx="27" cy="55" r="18" {...line} stroke={p} strokeWidth={9 + g} />
        <circle cx="73" cy="55" r="18" {...line} stroke={p} strokeWidth={9 + g} />
        <path d="M44 51 Q50 45 56 51 M10 49 L6 33 M90 49 L94 33" {...line} stroke={p} strokeWidth={8 + g} />
      </>
    ),
    top: (
      <>
        <circle cx="27" cy="55" r="14" fill="#c9f1ff" opacity="0.85" />
        <circle cx="73" cy="55" r="14" fill="#c9f1ff" opacity="0.85" />
        <path d="M19 56 L29 45 M65 56 L75 45" {...line} stroke="#fff" strokeWidth="5" />
      </>
    ),
  },
  clock: {
    paint: ["#8a94ff", "#3b30cc"],
    body: (p, g) => (
      <>
        <circle cx="50" cy="52" r="39" fill={p} stroke={p} strokeWidth={g} />
        <path d="M24 90 L31 80 M76 90 L69 80" {...line} stroke={p} strokeWidth={9 + g} />
      </>
    ),
    top: (
      <>
        <circle cx="50" cy="52" r="29" fill="#fffaf0" />
        <path d="M50 27 V31 M50 73 V77 M25 52 H29 M71 52 H75" {...line} stroke="#3b30cc" strokeWidth="4" />
        <path d="M50 35 V52 L62 60" {...line} stroke="#e2264f" strokeWidth="6" />
      </>
    ),
  },
  plant: {
    paint: ["#5fe6a4", "#0b8d55"],
    body: (p, g) => (
      <>
        <path d="M50 64 Q48 42 50 24 M50 50 Q32 48 20 26 Q44 24 50 44 M50 44 Q58 28 81 24 Q76 48 52 52" fill={p} stroke={p} strokeWidth={8 + g} strokeLinejoin="round" strokeLinecap="round" />
        <path d="M27 62 H73 L67 92 H33 Z" fill={g ? p : "#e2672a"} stroke={g ? p : "#e2672a"} strokeWidth={g} strokeLinejoin="round" />
      </>
    ),
    top: (
      <>
        <path d="M25 60 H75 V69 H25 Z" fill="#ff9455" />
        <path d="M27 32 Q38 36 46 46 M74 31 Q64 34 56 44" {...line} stroke="#d5ffe8" strokeWidth="3.5" opacity="0.8" />
      </>
    ),
  },
  candle: {
    paint: ["#ffe9b8", "#f0a94a"],
    body: (p, g) => (
      <>
        <path d="M22 90 H78" {...line} stroke={p} strokeWidth={10 + g} />
        <path d="M36 44 H64 V88 H36 Z" fill={p} stroke={p} strokeWidth={2 + g} strokeLinejoin="round" />
        <path d="M50 6 Q66 24 58 35 Q50 43 42 35 Q34 24 50 6 Z" fill={g ? p : "#ff7a1c"} stroke={g ? p : "#ff7a1c"} strokeWidth={g} strokeLinejoin="round" />
      </>
    ),
    top: (
      <>
        <path d="M50 19 Q57 28 53 34 Q50 37 47 34 Q43 28 50 19 Z" fill="#ffe45c" />
        <path d="M36 44 H64 V52 Q60 60 56 52 Q51 47 48 55 Q43 62 40 52 Q38 49 36 52 Z" fill="#fffaf0" />
        <path d="M50 38 V44" stroke="#7c3410" strokeWidth="4" strokeLinecap="round" />
      </>
    ),
  },
  hat: {
    paint: ["#c48bff", "#6d2bd0"],
    body: (p, g) => (
      <>
        <ellipse cx="50" cy="76" rx="43" ry="11" fill={p} stroke={p} strokeWidth={g} />
        <path d="M26 74 V30 Q26 18 38 18 H62 Q74 18 74 30 V74 Z" fill={p} stroke={p} strokeWidth={g} strokeLinejoin="round" />
      </>
    ),
    top: (
      <>
        <path d="M26 58 Q50 68 74 58 V69 Q50 79 26 69 Z" fill="#ffc021" />
        <path d="M35 30 V50" {...shine} />
      </>
    ),
  },
  apple: {
    paint: ["#ff7272", "#d3142c"],
    body: (p, g) => (
      <>
        <path d="M50 34 Q29 20 16 39 Q5 60 23 81 Q36 97 50 87 Q64 97 77 81 Q95 60 84 39 Q71 20 50 34 Z" fill={p} stroke={p} strokeWidth={g} strokeLinejoin="round" />
        <path d="M51 32 Q51 19 58 10" {...line} stroke={g ? p : "#8a4a22"} strokeWidth={7 + g} />
      </>
    ),
    top: (
      <>
        <path d="M58 24 Q72 8 86 16 Q74 32 58 24 Z" fill="#48d989" />
        <path d="M24 48 Q24 62 32 73" {...shine} strokeWidth={6} />
      </>
    ),
  },
  bell: {
    paint: ["#ffd84f", "#ea8206"],
    body: (p, g) => (
      <>
        <circle cx="50" cy="86" r="9" fill={p} stroke={p} strokeWidth={g} />
        <path d="M50 10 Q76 13 76 44 V61 L87 76 H13 L24 61 V44 Q24 13 50 10 Z" fill={p} stroke={p} strokeWidth={4 + g} strokeLinejoin="round" />
      </>
    ),
    top: (
      <>
        <path d="M17 73 H83" {...line} stroke="#a34f02" strokeWidth="4" opacity="0.55" />
        <path d="M34 56 V42 Q35 26 46 21" {...shine} strokeWidth={6} />
      </>
    ),
  },
  fish: {
    paint: ["#5fe6e0", "#0a86a8"],
    body: (p, g) => <path d="M7 51 Q34 16 66 46 L91 27 Q95 24 94 30 L88 51 L94 72 Q95 78 91 75 L66 56 Q34 86 7 51 Z" fill={p} stroke={p} strokeWidth={4 + g} strokeLinejoin="round" />,
    top: (
      <>
        <path d="M44 36 Q52 51 44 66 M56 41 Q61 51 56 61" {...line} stroke="#06566e" strokeWidth="4" opacity="0.5" />
        <circle cx="26" cy="46" r="7" fill="#fff" />
        <circle cx="25" cy="46" r="3.6" fill="#12365c" />
      </>
    ),
  },
};

/** The bare drawing for use inside another SVG: a sticker with a white edge, so it stands out in a dark room as well as in the light. */
export function ObjectArt({ id }: { id: ObjectId }) {
  const t = THINGS[id];
  // In the drawing's own space, not the shape's: a gradient along a straight line has no height and would not show.
  const paint = `floorplan-${id}`;
  return (
    <g>
      <defs>
        <linearGradient id={paint} gradientUnits="userSpaceOnUse" x1="0" y1="8" x2="0" y2="94">
          <stop offset="0" stopColor={t.paint[0]} />
          <stop offset="1" stopColor={t.paint[1]} />
        </linearGradient>
      </defs>
      <g transform="translate(0 7)">{t.body("#2b1377", 13)}</g>
      {t.body("#ffffff", 13)}
      {t.body(`url(#${paint})`, 0)}
      {t.top}
    </g>
  );
}

export function ObjectIcon({ id, className }: { id: ObjectId; className?: string }) {
  return (
    <svg viewBox="-4 -4 108 112" className={className} aria-hidden style={{ overflow: "visible" }}>
      <ObjectArt id={id} />
    </svg>
  );
}

/** What stands in a room, drawn as on an architect's plan, in a 40 x 40 box. It says "kitchen" before you have read it. */
const FURNITURE: Record<string, string> = {
  Kitchen: "M4 6 H36 V34 H4 Z M12 14 m-4 0 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 M28 14 m-4 0 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 M12 26 m-4 0 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 M28 26 m-4 0 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0",
  Hall: "M4 6 H36 V34 H4 Z M10 6 V34 M16 6 V34 M22 6 V34 M28 6 V34 M8 20 H30 M26 16 L31 20 L26 24",
  Study: "M3 8 H37 V20 H3 Z M14 26 H26 V36 H14 Z M9 14 H18",
  Bath: "M4 9 H36 Q38 9 38 12 V28 Q38 31 36 31 H4 Q2 31 2 28 V12 Q2 9 4 9 Z M10 14 H27 Q33 14 33 20 Q33 26 27 26 H10 Q7 26 7 23 V17 Q7 14 10 14 Z M11 20 h1",
  Bedroom: "M4 3 H36 V37 H4 Z M8 7 H18 V14 H8 Z M22 7 H32 V14 H22 Z M4 19 H36",
  Lounge: "M3 12 Q3 8 7 8 H33 Q37 8 37 12 V32 H31 V18 H9 V32 H3 Z M20 18 V32 M9 32 H31",
  Pantry: "M4 5 H36 V35 H4 Z M4 15 H36 M4 25 H36 M10 10 h1 M17 10 h1 M26 10 h1 M12 20 h1 M22 20 h1 M30 20 h1 M9 30 h1 M20 30 h1",
  Office: "M3 24 V6 H37 V16 H14 V34 H3 Z M24 22 H34 V32 H24 Z M22 9 H32",
  Library: "M3 4 H37 V13 H3 Z M3 27 H37 V36 H3 Z M9 4 V13 M14 4 V13 M21 4 V13 M29 4 V13 M8 27 V36 M17 27 V36 M23 27 V36 M31 27 V36",
  Garage: "M8 10 Q8 4 14 4 H26 Q32 4 32 10 V31 Q32 36 26 36 H14 Q8 36 8 31 Z M12 14 H28 M12 26 H28 M12 14 L14 20 H26 L28 14",
  Laundry: "M5 4 H35 V36 H5 Z M20 22 m-9 0 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0 M10 9 h6 M29 9 h1",
  Den: "M8 14 Q8 6 16 6 H24 Q32 6 32 14 V32 H8 Z M13 16 H27 V32 M13 16 V32 M8 20 H4 V34 H36 V20 H32",
  Studio: "M10 4 H30 V26 H10 Z M14 26 L9 37 M26 26 L31 37 M20 26 V34 M14 20 L19 13 L23 17 L26 14",
  Dining: "M20 20 m-11 0 a11 11 0 1 0 22 0 a11 11 0 1 0 -22 0 M15 3 H25 M15 37 H25 M3 15 V25 M37 15 V25",
  Nursery: "M6 5 H34 V35 H6 Z M12 5 V35 M18 5 V35 M24 5 V35 M30 5 V35",
  Porch: "M20 20 m-14 0 a14 14 0 1 0 28 0 a14 14 0 1 0 -28 0 M20 20 Q14 12 18 7 M20 20 Q28 14 33 18 M20 20 Q24 29 20 34 M20 20 Q10 22 7 18",
};
export const furnitureOf = (room: string) => FURNITURE[room] ?? FURNITURE.Study!;

/** Tiles in the wet rooms, a rug in the soft ones, boards in the rest. */
export type FloorKind = "tiles" | "rug" | "boards";
export const floorOf = (room: string): FloorKind =>
  ["Kitchen", "Bath", "Pantry", "Garage", "Laundry", "Porch"].includes(room) ? "tiles" : ["Bedroom", "Lounge", "Den", "Nursery", "Library"].includes(room) ? "rug" : "boards";
