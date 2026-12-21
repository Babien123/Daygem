import type { ObjectId } from "./logic";

/** Each object has its own colour, so shape and colour both help. Drawn in a 100 × 100 box. */
export const OBJECT_HEX: Record<ObjectId, string> = {
  key: "#ffd84d",
  mug: "#ff9f43",
  umbrella: "#4dabf7",
  book: "#ff5d5d",
  glasses: "#b18cff",
  clock: "#eceaf2",
  plant: "#5fd98a",
  candle: "#ffe9a8",
  hat: "#c98bd9",
  apple: "#ff6b6b",
  bell: "#ffc94d",
  fish: "#5ad1e6",
};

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

/** The bare drawing for use inside another SVG. */
export function ObjectArt({ id }: { id: ObjectId }) {
  const c = OBJECT_HEX[id];
  const line = { fill: "none", stroke: c, strokeWidth: 9, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (id) {
    case "key":
      return (
        <g>
          <circle cx="30" cy="50" r="17" {...line} />
          <path d="M47 50 H88 M74 50 V64 M86 50 V60" {...line} />
        </g>
      );
    case "mug":
      return (
        <g>
          <path d="M20 30 H68 V72 Q68 84 56 84 H32 Q20 84 20 72 Z" fill={c} />
          <path d="M68 40 H76 Q86 40 86 52 Q86 64 76 64 H68" {...line} strokeWidth={8} />
          <path d="M34 12 Q30 18 34 22 M46 10 Q42 17 46 22" fill="none" stroke={c} strokeWidth={4} strokeLinecap="round" opacity="0.55" />
        </g>
      );
    case "umbrella":
      return (
        <g>
          <path d="M10 50 Q50 2 90 50 Q80 42 70 50 Q60 42 50 50 Q40 42 30 50 Q20 42 10 50 Z" fill={c} />
          <path d="M50 50 V80 Q50 90 40 90 Q32 90 32 82" {...line} strokeWidth={7} />
        </g>
      );
    case "book":
      return (
        <g>
          <path d="M22 14 H76 Q80 14 80 18 V82 Q80 86 76 86 H22 Z" fill={c} />
          <rect x="22" y="14" width="12" height="72" fill="#000" opacity="0.25" />
          <path d="M44 32 H70 M44 44 H64" stroke="#fff" strokeWidth={5} strokeLinecap="round" opacity="0.5" />
        </g>
      );
    case "glasses":
      return (
        <g>
          <circle cx="28" cy="54" r="17" {...line} strokeWidth={8} />
          <circle cx="72" cy="54" r="17" {...line} strokeWidth={8} />
          <path d="M45 52 Q50 46 55 52 M11 50 L6 36 M89 50 L94 36" {...line} strokeWidth={7} />
        </g>
      );
    case "clock":
      return (
        <g>
          <circle cx="50" cy="50" r="36" fill={c} />
          <path d="M50 28 V50 L64 60" fill="none" stroke="#1b1a22" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );
    case "plant":
      return (
        <g>
          <path d="M30 62 H70 L64 90 H36 Z" fill="#b5835a" />
          <path d="M50 62 Q48 40 50 26 M50 46 Q34 44 26 28 Q44 26 50 42 M50 40 Q62 30 78 30 Q72 48 52 50" fill={c} stroke={c} strokeWidth={5} strokeLinejoin="round" />
        </g>
      );
    case "candle":
      return (
        <g>
          <rect x="38" y="40" width="24" height="50" rx="4" fill={c} />
          <path d="M50 8 Q62 22 56 32 Q50 38 44 32 Q38 22 50 8 Z" fill="#ff9f43" />
          <path d="M50 22 Q54 28 50 32 Q46 28 50 22 Z" fill="#fff3c4" />
        </g>
      );
    case "hat":
      return (
        <g>
          <ellipse cx="50" cy="74" rx="42" ry="10" fill={c} />
          <path d="M28 74 V34 Q28 26 36 26 H64 Q72 26 72 34 V74 Z" fill={c} />
          <rect x="28" y="56" width="44" height="9" fill="#000" opacity="0.3" />
        </g>
      );
    case "apple":
      return (
        <g>
          <path d="M50 32 Q30 20 18 38 Q8 58 24 78 Q36 94 50 84 Q64 94 76 78 Q92 58 82 38 Q70 20 50 32 Z" fill={c} />
          <path d="M50 32 Q50 20 56 12" fill="none" stroke="#8a5a3c" strokeWidth={5} strokeLinecap="round" />
          <path d="M56 22 Q70 10 78 18 Q66 28 56 22 Z" fill="#5fd98a" />
        </g>
      );
    case "bell":
      return (
        <g>
          <path d="M50 12 Q74 14 74 44 V62 L84 74 H16 L26 62 V44 Q26 14 50 12 Z" fill={c} />
          <circle cx="50" cy="84" r="8" fill={c} />
        </g>
      );
    case "fish":
      return (
        <g>
          <path d="M14 50 Q40 20 70 50 Q40 80 14 50 Z" fill={c} />
          <path d="M66 50 L90 32 V68 Z" fill={c} />
          <circle cx="30" cy="46" r="4" fill="#1b1a22" />
        </g>
      );
  }
}

export function ObjectIcon({ id, size }: { id: ObjectId; size: number | string }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden style={{ overflow: "visible" }}>
      <ObjectArt id={id} />
    </svg>
  );
}
