import { type CSSProperties, memo } from "react";
import { type HueId, paint } from "@/components/play/palette";
import b from "@/games/kit/Backdrop.module.css";
import s from "./Clapback.module.css";

/** A rounded bar from a point, leaning so many degrees: a finger. */
const bar = (x: number, y: number, len: number, w: number, deg: number): string => {
  const a = (deg * Math.PI) / 180;
  const [ux, uy, nx, ny, r] = [Math.sin(a) * len, -Math.cos(a) * len, (Math.cos(a) * w) / 2, (Math.sin(a) * w) / 2, w / 2];
  const at = (px: number, py: number) => `${px.toFixed(1)} ${py.toFixed(1)}`;
  return `M${at(x - nx, y - ny)}L${at(x - nx + ux, y - ny + uy)}A${r} ${r} 0 0 1 ${at(x + nx + ux, y + ny + uy)}L${at(x + nx, y + ny)}A${r} ${r} 0 0 1 ${at(x - nx, y - ny)}Z`;
};
/** An open left hand, its wrist at 0,0: four fingers, a palm and a thumb that points in towards the other hand. */
const FINGERS = [
  [-8.6, -21, 12, 5.4, -13],
  [-3.1, -23, 16, 5.8, -4],
  [2.6, -23, 16.5, 5.8, 3],
  [8, -21, 13, 5.6, 11],
] as const;
const HAND = `${FINGERS.map(([x, y, len, w, deg]) => bar(x, y, len, w, deg)).join("")}${bar(8, -8, 14, 6.4, 46)}M-11-24a5 5 0 0 1 5-4H6a5 5 0 0 1 5 4V-8A9 9 0 0 1 4 2H-4A9 9 0 0 1-11-8Z`;
const SHINE = FINGERS.map(([x, y, len, , deg]) => bar(x - 0.9, y - len * 0.45, len * 0.5, 1.7, deg)).join("");

function Arm({ side }: { side: -1 | 1 }) {
  return (
    <g transform={`translate(${side * 25} 0) scale(${-side} 1)`}>
      <g className={s.arm}>
        <path d="M-6.500-72h13l2 60h-17Z" className={s.skin} />
        <g transform="translate(0 -74)">
          <path d={HAND} transform="translate(0 3)" className={s.under} />
          <path d={HAND} className={s.skin} />
          <path d={SHINE} className={s.shine} />
        </g>
        <path d="M-9.500-44h19l6 110h-31Z" className={s.sleeve} />
        <path d="M-10.500-47h21v8h-21Z" className={s.cuff} />
      </g>
    </g>
  );
}

/** Who stands where: how far across, how far up, how large, in which colour, and how late they are on the beat. */
const FRONT: readonly (readonly [number, number, number, HueId, number])[] = [
  [-160, -26, 1.05, "blue", 20],
  [-70, -34, 1.05, "gold", 0],
  [16, -30, 1, "orange", 30],
  [108, 14, 1, "violet", 10],
  [200, 24, 1, "gold", 0],
  [292, 14, 1, "blue", 25],
  [384, -30, 1, "orchid", 5],
  [470, -34, 1.05, "orange", 35],
  [560, -26, 1.05, "violet", 15],
];
const BACK: readonly (readonly [number, number, number, number])[] = [
  [-116, -60, 0.9, 25],
  [-28, -70, 0.9, 40],
  [62, -14, 0.86, 15],
  [154, 2, 0.86, 35],
  [246, 2, 0.86, 20],
  [338, -14, 0.86, 45],
  [428, -70, 0.9, 10],
  [516, -60, 0.9, 30],
];

/** The front row, hands in the air. They clap with every clap there is: theirs, yours, and by themselves when you did well. */
export const Crowd = memo(function Crowd({ clap, verdict }: { clap: number; verdict?: string }) {
  const odd = clap ? (clap % 2 ? "a" : "b") : undefined;
  return (
    <span className={`${b.scene} ${s.front}`} aria-hidden>
      <svg className={b.ground} viewBox="0 0 400 200" preserveAspectRatio="xMidYMax meet">
        <g className={s.stand}>
          <g className={s.crowd} data-clap={odd} data-verdict={verdict}>
            {BACK.map(([x, y, z, d], i) => (
              <g key={i} transform={`translate(${x} ${190 + y}) scale(${z})`} className={s.back} style={{ "--late": `${d}ms` } as CSSProperties}>
                <Arm side={-1} />
                <Arm side={1} />
              </g>
            ))}
            {FRONT.map(([x, y, z, hue, d], i) => (
              <g key={i} transform={`translate(${x} ${196 + y}) scale(${z})`} style={{ ...paint(hue), "--late": `${d}ms` } as CSSProperties}>
                <g className={s.fan}>
                  <Arm side={-1} />
                  <Arm side={1} />
                  <path d="M0-124v-12M-13-120l-7-10M13-120l7-10" className={s.spark} />
                </g>
              </g>
            ))}
          </g>
        </g>
      </svg>
    </span>
  );
});
