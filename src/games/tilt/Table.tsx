import type { Ref } from "react";
import { HUES, type Hue } from "@/components/play/palette";

/** The table the labyrinth stands on, on a computer: two marble runs milled into it, and a handful of glass marbles. In units of the labyrinth, 100 x 140, and nothing is cut at its edge. */
const RUNS = [
  "M-190 26C-120 22 -104 6 -70 12S-26 44 -46 62S-96 74 -84 100S-30 112 -28 150",
  "M290 18C226 20 214 40 176 36S128 6 122 40S168 74 158 96S124 118 132 150",
];
/** [x, y, radius, hue, the swirl's hue, how it lies]. The first ones rest in the runs. */
const MARBLES: [number, number, number, Hue, Hue, number][] = [
  [-59, 17.5, 6.2, HUES.ice, HUES.pink, 20],
  [-39.6, 50, 6.2, HUES.gold, HUES.ruby, 70],
  [-73, 74.4, 6.2, HUES.violet, HUES.gold, 130],
  [-62, 108, 6.2, HUES.green, HUES.gold, 10],
  [-112, 21, 6.2, HUES.pink, HUES.ice, 90],
  [121.6, 44, 6.2, HUES.green, HUES.gold, 40],
  [146, 71.4, 6.2, HUES.pink, HUES.ice, 110],
  [150, 31.5, 6.2, HUES.gold, HUES.violet, 160],
  [142, 111, 6.2, HUES.ice, HUES.gold, 75],
  [208, 34, 6.2, HUES.violet, HUES.pink, 15],
  [-22, 92, 8.4, HUES.blue, HUES.ice, 145],
  [-110, 52, 10.5, HUES.teal, HUES.gold, 60],
  [-24, 22, 4.6, HUES.orchid, HUES.gold, 30],
  [-106, 122, 8, HUES.blue, HUES.pink, 100],
  [118, 82, 5, HUES.violet, HUES.green, 65],
  [186, 78, 11, HUES.blue, HUES.ice, 25],
  [178, 122, 7, HUES.teal, HUES.gold, 120],
  [186, 10, 5.4, HUES.orchid, HUES.gold, 80],
];

function Marble({ at: [x, y, r, hue, swirl, turn] }: { at: (typeof MARBLES)[number] }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${r})`}>
      <ellipse cx="0.3" cy="0.46" rx="1.02" ry="0.94" fill="#8f2a10" opacity="0.5" />
      <circle r="1" fill={hue.a} />
      <g transform={`rotate(${turn})`}>
        <path d="M-0.92 0C-0.5 -0.5 0.5 -0.5 0.92 0C0.4 0.06 -0.4 0.06 -0.92 0Z" fill={swirl.a} />
        <path d="M-0.92 0C-0.4 0.16 0.4 0.16 0.92 0C0.5 0.56 -0.5 0.56 -0.92 0Z" fill={`rgb(${hue.tint})`} />
        <path d="M-0.92 0C-0.4 -0.14 0.4 -0.14 0.92 0C0.4 0.16 -0.4 0.16 -0.92 0Z" fill="#ffffff" />
      </g>
      <circle r="1" fill="url(#tilt-shade)" />
      <circle r="0.965" fill="none" stroke={hue.lo} strokeWidth="0.07" opacity="0.55" />
      <ellipse cx="-0.38" cy="-0.46" rx="0.3" ry="0.19" fill="#ffffff" transform="rotate(-38 -0.38 -0.46)" />
      <path d="M0.3 0.74A0.8 0.8 0 0 0 0.74 0.3" fill="none" stroke="#ffffff" strokeWidth="0.1" strokeLinecap="round" opacity="0.7" />
    </g>
  );
}

export function Table({ marbles, className }: { marbles: Ref<SVGGElement>; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 140" aria-hidden>
      <defs>
        {/* Dark over flat colors: phones that force dark pages repaint light gradients. */}
        <radialGradient id="tilt-shade" cx="0.36" cy="0.3" r="0.78">
          <stop offset="0.45" stopColor="#2a1070" stopOpacity="0" />
          <stop offset="1" stopColor="#2a1070" stopOpacity="0.55" />
        </radialGradient>
      </defs>
      {RUNS.map((d) => (
        <g key={d} fill="none" strokeLinecap="round">
          <path d={d} stroke="#ffb184" strokeWidth="17" transform="translate(0 0.9)" />
          <path d={d} stroke="#a8300f" strokeWidth="16" />
          <path d={d} stroke="#cf4a1c" strokeWidth="14.4" transform="translate(0 1.4)" />
          <path d={d} stroke="#e4622c" strokeWidth="7" transform="translate(0 2.6)" />
        </g>
      ))}
      <g ref={marbles}>
        {MARBLES.map((m, i) => (
          <Marble key={i} at={m} />
        ))}
      </g>
    </svg>
  );
}
