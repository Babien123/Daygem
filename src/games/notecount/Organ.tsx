import { type CSSProperties, memo } from "react";
import b from "@/games/kit/Backdrop.module.css";
import s from "./NoteCount.module.css";

/** Half a front of pipes, from the middle outwards: how wide, and how far down it starts. The gaps are carved posts. */
const HALF: readonly (readonly [number, number] | null)[] = [
  [38, 26],
  [30, 50],
  [24, 76],
  [20, 100],
  null,
  [20, 96],
  [24, 70],
  [30, 42],
  [38, 14],
  [30, 42],
  [24, 70],
  [20, 96],
  null,
  [20, 100],
  [26, 72],
  [32, 44],
  [40, 16],
  [32, 44],
];

/** Every pipe there is, with its middle, and every post. The same organ in every round. */
const PIPES: { x: number; w: number; top: number; out: number }[] = [];
const POSTS: number[] = [];
{
  let x = 0;
  HALF.forEach((p, i) => {
    const w = p ? p[0] + 3 : 15;
    const at = i ? x + w / 2 : 0;
    for (const side of i ? [-1, 1] : [1]) {
      if (p) PIPES.push({ x: 200 + side * at, w: p[0], top: p[1], out: i });
      else POSTS.push(200 + side * at);
    }
    x = at + w / 2;
  });
}

function Pipe({ x, w, top, out }: (typeof PIPES)[number]) {
  const r = w / 2;
  const mouth = 326 - w;
  return (
    <g transform={`translate(${x} 0)`} data-hue={out > 12 ? 2 : out > 4 ? 1 : 0} style={{ "--out": out } as CSSProperties}>
      <g className={s.pipe}>
        <path d={`M${-r} ${top}V${mouth + 8}L${-r * 0.34} 366H${r * 0.34}L${r} ${mouth + 8}V${top}Z`} className={s.tin} />
        <path d={`M${r * 0.42} ${top}V${mouth + 8}L${r * 0.14} 366H${r * 0.34}L${r} ${mouth + 8}V${top}Z`} className={s.shade} />
        <path d={`M${-r * 0.7} ${top}V${mouth - 9}M${-r * 0.7} ${mouth + 11}L${-r * 0.24} 362`} strokeWidth={w * 0.16} className={s.gloss} />
        <ellipse cy={top} rx={r} ry={w * 0.15} className={s.rim} />
        <ellipse cy={top} rx={r * 0.74} ry={w * 0.09} className={s.hole} />
        <path d={`M${-r} ${top + w * 0.32}Q0 ${top + w * 0.62} ${r} ${top + w * 0.32}`} strokeWidth={w * 0.13} className={s.band} />
        <path d={`M${-r * 0.72} ${mouth}Q0 ${mouth - w * 0.72} ${r * 0.72} ${mouth}Z`} className={s.hole} />
        <path d={`M${-r * 0.78} ${mouth + 2}H${r * 0.78}`} strokeWidth={w * 0.12} className={s.band} />
        <path d={`M${-r} ${top}V${mouth + 8}L${-r * 0.34} 366H${r * 0.34}L${r} ${mouth + 8}V${top}Z`} className={s.lit} />
      </g>
      <circle cy={top - w * 0.5} r={w * 0.34} className={s.puff} />
    </g>
  );
}

/** The great organ the notes come out of. It looks the same whatever you hear, and only sings along once you have counted right. */
export const Organ = memo(function Organ() {
  return (
    <span className={b.scene} aria-hidden>
      <svg className={`${b.all} ${s.organ}`} viewBox="0 0 400 450" preserveAspectRatio="xMidYMax meet">
        {POSTS.map((x) => (
          <g key={x} transform={`translate(${x} 0)`}>
            <path d="M-6 118H6V366H-6Z" className={s.post} />
            <path d="M-3.500 130V362" className={s.postLight} />
            <path d="M-9 118H9V108H-9ZM0 82a11 11 0 0 1 7 20H-7A11 11 0 0 1 0 82Z" className={s.post} />
          </g>
        ))}
        {PIPES.map((p) => (
          <Pipe key={p.x} {...p} />
        ))}
        <path d="M-320 366H720V460H-320Z" className={s.chest} />
        <path d="M-320 361H720V373H-320Z" className={s.ledge} />
        <path d="M-320 373H720" className={s.ledgeShade} />
        {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => (
          <g key={i} transform={`translate(${200 + i * 104} 0)`}>
            <path d="M-43 460V405a43 18 0 0 1 86 0V460Z" className={s.arch} />
            <path d="M-31 460V412a31 13 0 0 1 62 0V460Z" className={s.archIn} />
          </g>
        ))}
      </svg>
    </span>
  );
});
