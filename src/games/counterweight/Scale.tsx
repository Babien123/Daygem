import type React from "react";
import type { Pan, Shape } from "./logic";
import s from "./Counterweight.module.css";

/** Where things hang, in drawing units. The beam turns on PIVOT, the bowls hang from its ends. */
const CX = 110;
const PIVOT = 22;
const ARM = 46;
const RIM = 54;
const HALF = 37;
/** Width and height of the drawing: its height is nothing but the scale, so it can be shown as big as there is room. */
export const SCALE_BOX = { x: CX - ARM - HALF - 4, y: 4, w: 2 * (ARM + HALF + 4), h: 112 };
/** Where the right bowl's load hangs, in percent of the drawing. */
export const RIGHT_BOWL = { left: `${((CX + ARM - SCALE_BOX.x) / SCALE_BOX.w) * 100}%`, top: "47%" };

/** What sits at the bottom of a pile first: flat things, then round ones, the pointed ones on top. */
const ORDER: readonly Shape[] = ["square", "circle", "triangle", "diamond"];
const NAMES: Record<Shape, string> = { circle: "circle", square: "square", triangle: "triangle", diamond: "diamond" };
const describe = (pan: Pan) =>
  ORDER.filter((k) => pan[k]).map((k) => `${pan[k]} ${NAMES[k]}${pan[k] === 1 ? "" : "s"}`).join(" and ") || "nothing";

/** The beam: thick over the post, slim at both ends. */
const SPAN = ARM - 9;
const BEAM = `M${CX - ARM - 6} ${PIVOT + 1.5}q0-3.5 4-3.8q${SPAN * 0.65}-1.7 ${SPAN}-4.2q11-1.6 22 0q${SPAN * 0.35} 2.5 ${SPAN} 4.2q4 .3 4 3.8t-4 3.6q${-SPAN * 0.65} .8 ${-SPAN} 3q-11 1.5-22 0q${-SPAN * 0.35}-2.2 ${-SPAN}-3q-4-.1-4-3.6Z`;

/** The paints for every scale on the page. Put it once somewhere before them. */
export function ScaleDefs() {
  return (
    <svg width="0" height="0" className={s.defs} aria-hidden focusable="false">
      <defs>
        <linearGradient id="cw-brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffca54" /><stop offset=".34" stopColor="#ffc03a" /><stop offset=".72" stopColor="#ec9f1d" /><stop offset="1" stopColor="#b5650a" /></linearGradient>
        <linearGradient id="cw-post" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#c47a12" /><stop offset=".34" stopColor="#ffca54" /><stop offset=".62" stopColor="#fbb42c" /><stop offset="1" stopColor="#b5650a" /></linearGradient>
        <linearGradient id="cw-bowl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffca54" /><stop offset=".42" stopColor="#ffbd33" /><stop offset="1" stopColor="#c2700c" /></linearGradient>
        <radialGradient id="cw-inside" cx=".5" cy=".9" r=".8"><stop offset="0" stopColor="#e79a22" /><stop offset="1" stopColor="#a3590a" /></radialGradient>
        <radialGradient id="cw-knob" cx=".36" cy=".3" r=".8"><stop offset="0" stopColor="#ffc956" /><stop offset=".5" stopColor="#ffbf38" /><stop offset="1" stopColor="#b5650a" /></radialGradient>
        <radialGradient id="cw-ball" cx=".36" cy=".28" r=".82"><stop offset="0" stopColor="#8fdcff" /><stop offset=".3" stopColor="#7fd2ff" /><stop offset=".66" stopColor="#3fb0ff" /><stop offset="1" stopColor="#1b6fe0" /></radialGradient>
        <linearGradient id="cw-box" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffb79c" /><stop offset=".45" stopColor="#ff6b4a" /><stop offset="1" stopColor="#dc2f36" /></linearGradient>
        <linearGradient id="cw-side" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b8ec5a" /><stop offset="1" stopColor="#7ed321" /></linearGradient>
        <linearGradient id="cw-shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7bcf2a" /><stop offset="1" stopColor="#3d9a12" /></linearGradient>
        <symbol id="cw-circle" viewBox="0 0 20 20">
          <circle cx="10" cy="10" r="9.3" fill="url(#cw-ball)" stroke="#e4f7ff" strokeWidth=".7" />
          <ellipse cx="7.8" cy="7" rx="5.2" ry="4.1" transform="rotate(-32 7.8 7)" fill="#fff" opacity=".3" />
          <ellipse cx="7" cy="5.8" rx="2.7" ry="1.8" transform="rotate(-32 7 5.8)" fill="#fff" />
          <path d="M4.4 14.6a7.4 7.4 0 0 0 9.4 1.8" fill="none" stroke="#c9f1ff" strokeWidth="1" strokeLinecap="round" opacity=".7" />
        </symbol>
        <symbol id="cw-square" viewBox="0 0 20 20">
          <rect x=".9" y=".9" width="18.2" height="18.2" rx="3.6" fill="url(#cw-box)" />
          <path d="M15 1.2a3.6 3.6 0 0 1 4.1 3.4v10.8a3.6 3.6 0 0 1-4.1 3.4Z" fill="#a8152c" opacity=".34" />
          <rect x="1.4" y="1.4" width="17.2" height="17.2" rx="3.2" fill="none" stroke="#ffd8c8" strokeWidth=".8" opacity=".75" />
          <path d="M4.2 4.4h7.4" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" opacity=".92" />
        </symbol>
        <symbol id="cw-triangle" viewBox="0 0 20 20">
          <path d="M10 1.6 1.7 17.6h16.6Z" fill="url(#cw-side)" stroke="url(#cw-side)" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M10 1.6 18.3 17.6h-7.1Z" fill="url(#cw-shade)" stroke="url(#cw-shade)" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M8.8 5.4 4.6 13.5" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" opacity=".9" />
        </symbol>
        <symbol id="cw-diamond" viewBox="0 0 20 20">
          <path d="M10 .8 18.8 9.4 10 19.2 1.2 9.4Z" fill="#ff5fc0" stroke="#ff8fd6" strokeWidth=".9" strokeLinejoin="round" />
          <path d="M10 .8 6.4 9.4H1.2Z" fill="#ffc4ea" /><path d="M10 .8 6.4 9.4h7.2Z" fill="#ff93d8" /><path d="M10 .8 13.6 9.4h5.2Z" fill="#ff6cc6" />
          <path d="M6.4 9.4 10 19.2 1.2 9.4Z" fill="#ff7ccd" /><path d="M13.6 9.4 10 19.2 18.8 9.4Z" fill="#d02a94" /><path d="M6.4 9.4h7.2L10 19.2Z" fill="#ee46ac" />
          <path d="M5 7.6 8.6 3.6" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" opacity=".95" />
        </symbol>
      </defs>
    </svg>
  );
}

/** One shape on its own, as on the answer buttons. */
export function ShapeGlyph({ shape, className }: { shape: Shape; className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} aria-hidden focusable="false">
      <use href={`#cw-${shape}`} width="20" height="20" />
    </svg>
  );
}

/** How many rows a pile may have for the width of its lowest row, so it stays clear of the beam. */
const ROWS: Record<number, number> = { 3: 2, 4: 3, 5: 3, 6: 4, 7: 5, 8: 6, 9: 6, 10: 7 };

/** Each thing's place in a bowl, stacked like oranges. Many small ones are drawn smaller so the pile fits. */
function pile(pan: Pan): { shape: Shape; x: number; y: number; size: number }[] {
  const items = ORDER.flatMap((k) => Array.from({ length: pan[k] ?? 0 }, () => k));
  let wide = 3;
  const room = (w: number) => Array.from({ length: ROWS[w]! }, (_, i) => w - i).reduce((a, b) => a + b, 0);
  while (wide < 10 && room(wide) < items.length) wide++;
  const size = Math.min(19, 66 / wide);
  const round = items.every((k) => k === "circle");
  const out: { shape: Shape; x: number; y: number; size: number }[] = [];
  let at = 0;
  for (let r = 0; at < items.length; r++) {
    const row = items.slice(at, at + Math.max(1, wide - r));
    // A row that isn't full still rests between the things below it, not right on top of one.
    const lean = r > 0 && (wide - r - row.length) % 2 ? 0.5 : 0;
    row.forEach((shape, i) => out.push({ shape, size, x: (i - (row.length - 1) / 2 + lean) * (size + 0.4), y: RIM + 3.6 - size / 2 - r * size * (round ? 0.87 : 1) }));
    at += row.length;
  }
  return out;
}

function Bowl({ side, pan, tag, drop }: { side: -1 | 1; pan: Pan | null; tag?: number; drop?: boolean }) {
  return (
    <g transform={`translate(${CX + side * ARM} ${PIVOT})`}>
      <g className={s.pan}>
        <path d={`M0 2 ${-HALF} ${RIM}M0 2 ${HALF} ${RIM}`} className={s.chainBack} />
        <path d={`M0 2 ${-HALF} ${RIM}M0 2 ${HALF} ${RIM}`} className={s.chain} />
        <ellipse cy={RIM} rx={HALF} ry={5.4} fill="url(#cw-inside)" />
        {pan &&
          pile(pan).map((p, i) => (
            <g key={i} className={drop ? s.drop : undefined} style={drop ? { animationDelay: `${i * 26}ms` } : undefined}>
              <use href={`#cw-${p.shape}`} x={p.x - p.size / 2} y={p.y - p.size / 2} width={p.size} height={p.size} />
            </g>
          ))}
        <path d={`M${-HALF} ${RIM}a${HALF} 5.4 0 0 0 ${HALF * 2} 0c-1.5 13-15 20.5-${HALF} 20.5s-35.5-7.5-${HALF}-20.5Z`} fill="url(#cw-bowl)" />
        <path d={`M${-HALF} ${RIM}a${HALF} 5.4 0 0 0 ${HALF * 2} 0`} fill="none" stroke="#fff6cf" strokeWidth="1.5" strokeLinecap="round" />
        <path d={`M${-HALF + 7} ${RIM + 9.5}c3 4.5 8 7 13 8`} fill="none" stroke="#fffbe6" strokeWidth="2.2" strokeLinecap="round" opacity=".8" />
        {tag !== undefined && <text y={RIM + 17} className={s.tag}>{tag}</text>}
        <circle cy="1" r="4.4" fill="url(#cw-knob)" stroke="#b5650a" strokeWidth=".8" />
      </g>
    </g>
  );
}

/**
 * A balance: `tilt` in degrees, positive drops the right side. The bowls hang straight as the beam turns.
 * `lamp` is the light on its pivot: green when it is level.
 */
export function Scale({
  left,
  right,
  tilt = 0,
  lamp,
  swing,
  tags,
  drop,
  label,
  style,
  className,
}: {
  left: Pan;
  right: Pan | null;
  tilt?: number;
  lamp?: "good" | "bad";
  /** Which way it comes to rest: "in" as it is put down, "level" when the last weight makes it even. */
  swing?: "in" | "level";
  /** What each bowl weighs, written on it. */
  tags?: [number, number | undefined];
  /** The right bowl's load falls in. */
  drop?: boolean;
  label?: string;
  style?: React.CSSProperties;
  className?: string;
}) {
  return (
    <svg
      viewBox={`${SCALE_BOX.x} ${SCALE_BOX.y} ${SCALE_BOX.w} ${SCALE_BOX.h}`}
      className={`${s.scale} ${className ?? ""}`}
      style={{ ...style, ["--tilt" as string]: `${tilt}deg` }}
      data-lamp={lamp}
      data-swing={swing}
      {...(label ? { role: "img", "aria-label": `${label}: ${describe(left)} against ${right ? describe(right) : "an empty bowl"}` } : { "aria-hidden": true })}
    >
      <ellipse cx={CX} cy="112.5" rx="52" ry="3.4" className={s.ground} />
      <path d={`M${CX - 23} 106q3-7 14-8.5h18q11 1.5 14 8.5Z`} fill="url(#cw-post)" />
      <rect x={CX - 31} y="105" width="62" height="7.5" rx="3.7" fill="url(#cw-brass)" />
      <path d={`M${CX - 27} 107h54`} stroke="#fffbe6" strokeWidth="1.3" strokeLinecap="round" opacity=".8" />
      <path d={`M${CX - 3.4} ${PIVOT}h6.8l1.9 77h-10.6Z`} fill="url(#cw-post)" />
      <path d={`M${CX - 1.3} ${PIVOT + 11}v64`} stroke="#fff3c4" strokeWidth="1.7" strokeLinecap="round" opacity=".7" />
      <g fill="url(#cw-brass)"><rect x={CX - 7} y="58" width="14" height="4.6" rx="2.3" /><rect x={CX - 8.5} y="92" width="17" height="5" rx="2.5" /></g>
      <g className={s.beam}>
        <path d={`M${CX - 5} ${PIVOT - 5} ${CX} ${PIVOT - 17} ${CX + 5} ${PIVOT - 5}Z`} fill="url(#cw-brass)" stroke="#ffe9a6" strokeWidth=".8" strokeLinejoin="round" />
        <path d={BEAM} fill="url(#cw-brass)" />
        <path d={`M${CX - ARM - 1} ${PIVOT - 0.6}q${(ARM - 12) * 0.62}-1.7 ${ARM - 12}-4.4q13-1.5 26 0q${(ARM - 12) * 0.38} 2.7 ${ARM - 12} 4.4`} fill="none" stroke="#fffbe6" strokeWidth="1.3" strokeLinecap="round" opacity=".85" />
        <Bowl side={-1} pan={left} tag={tags?.[0]} />
        <Bowl side={1} pan={right} tag={tags?.[1]} drop={drop} />
      </g>
      <circle cx={CX} cy={PIVOT} r="9" fill="url(#cw-knob)" stroke="#b5650a" strokeWidth=".8" />
      <circle cx={CX} cy={PIVOT} r="4.7" className={s.lamp} />
      <circle cx={CX - 1.4} cy={PIVOT - 1.6} r="1.3" fill="#fff" opacity=".9" />
    </svg>
  );
}
