import type { Dir } from "./logic";

/** The cover's arrow: a thick shaft and a wide head, pointing right, around 0, 0. */
const ARROW = "M-25,-6 H1 V-20 L25,0 L1,20 V6 H-25Z";
const TONES = {
  /** a neighbour, or the middle one before you have answered */
  pale: { hi: "#ffffff", mid: "#ffd3ea", lo: "#e383ba", edge: "#8f1f63" },
  /** the ones that don't count once another one glows */
  dim: { hi: "#ffb3d9", mid: "#ea6cab", lo: "#c43f88", edge: "#7d1555" },
  gold: { hi: "#fff6bf", mid: "#ffd034", lo: "#ff961c", edge: "#a53c08" },
  good: { hi: "#dcfff0", mid: "#4fe8ab", lo: "#0fae70", edge: "#045234" },
  bad: { hi: "#ffd6de", mid: "#ff6a80", lo: "#dc2748", edge: "#7c0a24" },
} as const;
export type Tone = keyof typeof TONES;

/** The colours, once per page: every arrow points at them. */
export function ArrowPaint() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden>
      <defs>
        {Object.entries(TONES).map(([name, c]) => (
          <linearGradient key={name} id={`arrow-${name}`} x1="0" y1="0" x2="0.35" y2="1">
            <stop offset="0" stopColor={c.hi} />
            <stop offset="0.45" stopColor={c.mid} />
            <stop offset="1" stopColor={c.lo} />
          </linearGradient>
        ))}
      </defs>
    </svg>
  );
}

export function Arrow({ dir, tone }: { dir: Dir; tone: Tone }) {
  const flip = dir === "left" ? "scale(-1 1)" : undefined;
  const fill = `url(#arrow-${tone})`;
  const { edge } = TONES[tone];
  return (
    <svg viewBox="-28.4 -23.6 56.8 52.6" aria-hidden>
      {/* its thickness, always seen from above */}
      <path d={ARROW} transform={`translate(0 5) ${flip ?? ""}`} fill={edge} stroke={edge} strokeWidth="6" strokeLinejoin="round" />
      <g transform={flip}>
        <path d={ARROW} fill={fill} stroke={fill} strokeWidth="6" strokeLinejoin="round" />
        <path d="M-25,-8 H-1 V-21.4 L22,-2.6" fill="none" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" opacity="0.95" />
      </g>
    </svg>
  );
}
