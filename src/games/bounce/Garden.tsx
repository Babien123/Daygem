import type { CSSProperties } from "react";
import s from "./Bounce.module.css";

/** The garden round the field, on a computer: mushrooms with caps as bouncy as the ball. They give a little each time it bounces (bop in BounceGame). */

/** Light, colour, shade and spots of a cap. */
const CAPS = {
  pink: ["#ff9ccb", "#f2559f", "#a81a63", "#ffd6e9"],
  violet: ["#c3a5ff", "#8b5cf6", "#4c22b4", "#e6dbff"],
  gold: ["#ffd468", "#fb9d1c", "#b4540a", "#ffeebf"],
  ice: ["#8fe0ff", "#2ea9ee", "#0c5fa6", "#d6f4ff"],
  ruby: ["#ff98ac", "#f04668", "#9c1238", "#ffd5dd"],
} as const;

interface Shroom {
  hue: keyof typeof CAPS;
  /** Where it stands, how wide the cap is and how high above the bottom edge: per cent of the height of the garden, from its outer edge. */
  x: number;
  wide: number;
  up: number;
  /** How long the stalk is: 100 is as long as the cap is wide. */
  tall: number;
  lean?: number;
}

const LEFT: Shroom[] = [
  { hue: "violet", x: 39, wide: 29, up: 7, tall: 165, lean: 5 },
  { hue: "ice", x: -9, wide: 25, up: 8, tall: 178, lean: 4 },
  { hue: "pink", x: 5, wide: 45, up: 3, tall: 62, lean: -4 },
  { hue: "gold", x: 45, wide: 19, up: 1, tall: 52, lean: 6 },
  { hue: "ruby", x: 66, wide: 13, up: 3, tall: 46, lean: -5 },
];
const RIGHT: Shroom[] = [
  { hue: "gold", x: 3, wide: 34, up: 6, tall: 140, lean: 4 },
  { hue: "pink", x: 61, wide: 21, up: 7, tall: 150, lean: -5 },
  { hue: "ice", x: 27, wide: 40, up: 2, tall: 56, lean: 5 },
  { hue: "violet", x: 14, wide: 17, up: 1, tall: 50, lean: -6 },
  { hue: "ruby", x: -7, wide: 15, up: 2, tall: 48 },
];

const SPOTS = [[33, 25, 8.4, 6.6], [60, 15, 6, 4.2], [75, 35, 8.2, 7.2], [51, 41, 6.6, 5.2], [17, 43, 4, 4.8], [90, 47, 2.6, 3.8], [40, 9.5, 3.2, 1.8]] as const;

function Mushroom({ hue, x, wide, up, tall, lean = 0 }: Shroom) {
  const [light, color, shade, spot] = CAPS[hue];
  const foot = 56 + tall;
  // A long stalk is slimmer than a short one, for its cap.
  const w = 11 + 260 / (tall + 24);
  const look = { "--x": `${x}cqh`, "--wide": `${wide}cqh`, "--up": `${up}cqh`, "--lean": `${lean}deg` } as CSSProperties;
  return (
    <span className={s.shroom} style={look}>
      <svg viewBox={`0 0 100 ${foot + 6}`} data-bop>
        <path d={`M${50 - w} 52 C${50 - w + 3} ${52 + tall * 0.45} ${50 - w} ${52 + tall * 0.75} ${50 - w * 1.5} ${foot - 2} Q50 ${foot + 7} ${50 + w * 1.5} ${foot - 2} C${50 + w} ${52 + tall * 0.75} ${50 + w - 3} ${52 + tall * 0.45} ${50 + w} 52Z`} fill="#fff0d6" />
        <path d={`M${50 + w * 0.1} 52 C${50 + w * 0.3} ${52 + tall * 0.45} ${50 + w * 0.2} ${52 + tall * 0.75} ${50 + w * 0.3} ${foot + 2} Q${50 + w} ${foot + 1} ${50 + w * 1.5} ${foot - 2} C${50 + w} ${52 + tall * 0.75} ${50 + w - 3} ${52 + tall * 0.45} ${50 + w} 52Z`} fill="#eebd86" />
        <path d={`M${50 - w} 58 Q50 68 ${50 + w} 58 L${50 + w - 1} 70 Q50 80 ${50 - w + 1} 70Z`} fill="#8a3f1c" opacity="0.28" />
        <path d="M4 50 C4 16 26 3 50 3 C74 3 96 16 96 50 C96 60 74 65 50 65 C26 65 4 60 4 50Z" fill={shade} />
        <path d="M4 50 C4 16 26 3 50 3 C74 3 96 16 96 50 C90 55.5 70 58 50 58 C30 58 10 55.5 4 50Z" fill={color} />
        <path d="M9 45 C11 20 30 7.5 53 7 C36 13 23 26 20 49.5 Q12 49 9 45Z" fill={light} />
        {SPOTS.map(([cx, cy, rx, ry]) => (
          <ellipse key={cx} cx={cx} cy={cy} rx={rx} ry={ry} fill={spot} />
        ))}
      </svg>
    </span>
  );
}

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Tufts of grass along the ground: all blades in one shape. */
function grass(from: number, to: number, step: number, y: (x: number) => number, tall: number): string {
  let d = "";
  for (let x = from, i = 0; x < to; x += step, i++) {
    const h = tall * (0.65 + ((i * 7) % 5) * 0.13);
    const tip = x + (((i * 5) % 7) - 3) * 0.5;
    d += `M${r1(x - 0.8)} ${r1(y(x) + 1)}Q${r1(x - 0.4)} ${r1(y(x) - h * 0.5)} ${r1(tip)} ${r1(y(x) - h)}Q${r1(x + 0.9)} ${r1(y(x) - h * 0.4)} ${r1(x + 0.9)} ${r1(y(x) + 1)}Z`;
  }
  return d;
}

const back = (x: number) => 85 + Math.sin(x / 15) * 2.6;
const front = (x: number) => 94 + Math.sin(x / 19 + 2) * 1.8;
const line = (y: (x: number) => number) => {
  let d = "M-10 110";
  for (let x = -10; x <= 110; x += 5) d += `L${x} ${r1(y(x))}`;
  return `${d}L110 110Z`;
};

/** A strand that hangs from the top edge, with leaves on both sides and a flower at its end. */
function Vine({ x, long, bend, flower }: { x: number; long: number; bend: number; flower: keyof typeof CAPS }) {
  const at = (t: number) => [x + Math.sin(t * Math.PI) * bend + t * bend * 0.4, -3 + long * t] as const;
  const n = Math.round(long / 4.2);
  let stem = "";
  let dark = "";
  let lit = "";
  for (let i = 0; i <= n; i++) {
    const [px, py] = at(i / n);
    stem += `${i ? "L" : "M"}${r1(px)} ${r1(py)}`;
    if (!i || i === n) continue;
    const size = 3.4 * (1 - (i / n) * 0.35);
    dark += `M${r1(px)} ${r1(py)}q${r1(size * 0.5)} ${r1(-size * 0.7)} ${r1(size * 1.35)} ${r1(size * 0.35)}q${r1(-size * 0.7)} ${r1(size * 0.75)} ${r1(-size * 1.35)} ${r1(-size * 0.35)}Z`;
    lit += `M${r1(px)} ${r1(py + 1.6)}q${r1(-size * 0.5)} ${r1(-size * 0.7)} ${r1(-size * 1.35)} ${r1(size * 0.35)}q${r1(size * 0.7)} ${r1(size * 0.75)} ${r1(size * 1.35)} ${r1(-size * 0.35)}Z`;
  }
  const [fx, fy] = at(1);
  const [light, color, , spot] = CAPS[flower];
  return (
    <g>
      <path d={stem} fill="none" stroke="#0f7a4c" strokeWidth="0.8" />
      <path d={dark} fill="#17985e" />
      <path d={lit} fill="#4fdc93" />
      {[0, 72, 144, 216, 288].map((turn) => (
        <ellipse key={turn} cx={r1(fx)} cy={r1(fy - 2.1)} rx="1.7" ry="2.3" fill={turn % 144 ? color : light} transform={`rotate(${turn} ${r1(fx)} ${r1(fy)})`} />
      ))}
      <circle cx={r1(fx)} cy={r1(fy)} r="1.5" fill={spot} />
    </g>
  );
}

const SPORES = [[12, 30, 0.8], [27, 18, 0.5], [35, 38, 0.6], [52, 24, 0.9], [62, 44, 0.5], [74, 15, 0.7], [70, 33, 0.4], [44, 11, 0.4], [18, 44, 0.45]] as const;
const DAISIES = [[24, 93.5], [40, 95], [59, 95.4], [73, 92.8], [8, 95.8]] as const;

export function Garden({ side }: { side: "left" | "right" }) {
  return (
    <div className={s.side} data-side={side} aria-hidden>
      <svg className={s.ground} viewBox="0 0 100 100">
        <Vine x={6} long={side === "left" ? 24 : 34} bend={3} flower="gold" />
        <Vine x={19} long={side === "left" ? 38 : 19} bend={-3} flower={side === "left" ? "pink" : "ice"} />
        <Vine x={34} long={side === "left" ? 17 : 28} bend={3} flower={side === "left" ? "ice" : "pink"} />
        <Vine x={51} long={side === "left" ? 27 : 13} bend={-2} flower="violet" />
        <Vine x={68} long={side === "left" ? 14 : 23} bend={3} flower={side === "left" ? "pink" : "gold"} />
        {SPORES.map(([x, y, r]) => (
          <circle key={x} cx={x} cy={y} r={r} fill="#ffe28a" opacity="0.8" />
        ))}
        <path d={grass(-6, 104, 2.6, back, 6)} fill="#1fb573" />
        <path d={line(back)} fill="#17a467" />
      </svg>
      {(side === "left" ? LEFT : RIGHT).slice(0, 2).map((m) => (
        <Mushroom key={m.x} {...m} />
      ))}
      <svg className={s.ground} viewBox="0 0 100 100">
        <path d={grass(-6, 104, 2.2, front, 6.5)} fill="#5ae39a" />
        <path d={line(front)} fill="#35cc80" />
      </svg>
      {(side === "left" ? LEFT : RIGHT).slice(2).map((m) => (
        <Mushroom key={m.x} {...m} />
      ))}
      <svg className={s.ground} viewBox="0 0 100 100">
        <path d={grass(-6, 104, 3.1, (x) => front(x) + 4.5, 5.5)} fill="#8bf2b8" />
        {DAISIES.map(([x, y], i) => (
          <g key={x}>
            {[0, 60, 120, 180, 240, 300].map((turn) => (
              <ellipse key={turn} cx={x} cy={y - 1.25} rx="0.75" ry="1.25" fill={i % 2 ? "#ffd1e6" : "#ffffff"} transform={`rotate(${turn} ${x} ${y})`} />
            ))}
            <circle cx={x} cy={y} r="0.75" fill="#ffc531" />
          </g>
        ))}
      </svg>
    </div>
  );
}
