import { type CSSProperties, Fragment, type ReactNode } from "react";
import type { Dir } from "./logic";
import s from "./RushDrag.module.css";

const LUGS = [62, 104, 150, 196, 238];

/** A bright metal part: flat white with the shading over it. Phones that force dark pages turn light gradients black, never a flat fill. */
const steel = (part: (fill: string) => ReactNode) => ["#fff", "url(#rushdrag-rim)"].map((fill) => <Fragment key={fill}>{part(fill)}</Fragment>);

/**
 * The snare from the game's cover. The sticks play the reference bar with you (`beat` counts it, -1 between bars),
 * then rest on the skin: from there on nothing here moves in time with the groove.
 */
export function Snare({ beat, resting, way }: { beat: number; resting: boolean; way?: Dir }) {
  const stick = (side: "left" | "right") => {
    const mine = beat >= 0 && beat % 2 === (side === "left" ? 0 : 1);
    return (
      <g key={mine ? `${side}${beat}` : side} className={s.stick} data-side={side} data-hit={mine || undefined} data-rest={resting || undefined}>
        <path d="M0 -4.5L122 -3a7.5 6.5 0 1 1 0 6L0 4.5a4.5 4.5 0 0 1 0 -9Z" fill="#8c3a12" transform="translate(0 4)" />
        <path d="M0 -4.5L122 -3a7.5 6.5 0 1 1 0 6L0 4.5a4.5 4.5 0 0 1 0 -9Z" fill="#ffeec2" />
        <path d="M0 -4.5L122 -3a7.5 6.5 0 1 1 0 6L0 4.5a4.5 4.5 0 0 1 0 -9Z" fill="url(#rushdrag-stick)" stroke="#fff3d6" strokeWidth={1.2} />
        <path d="M6 -1.5H112" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" opacity={0.9} />
      </g>
    );
  };
  return (
    <svg viewBox="4 62 292 268" className={s.snare} aria-hidden>
      <defs>
        <linearGradient id="rushdrag-shell" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#1487c4" />
          <stop offset=".22" stopColor="#8fe2fb" />
          <stop offset=".46" stopColor="#35c6ee" />
          <stop offset="1" stopColor="#1465b0" />
        </linearGradient>
        <linearGradient id="rushdrag-rim" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#5f62c8" stopOpacity={0.26} />
          <stop offset=".25" stopColor="#5f62c8" stopOpacity={0} />
          <stop offset=".6" stopColor="#5f62c8" stopOpacity={0.42} />
          <stop offset="1" stopColor="#5f62c8" stopOpacity={0.88} />
        </linearGradient>
        <radialGradient id="rushdrag-skin" cx="42%" cy="36%" r="75%">
          <stop offset="0" stopColor="#a07cf0" stopOpacity={0} />
          <stop offset=".6" stopColor="#a07cf0" stopOpacity={0.12} />
          <stop offset="1" stopColor="#a07cf0" stopOpacity={0.62} />
        </radialGradient>
        <linearGradient id="rushdrag-stick" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#ee9d45" stopOpacity={0} />
          <stop offset="1" stopColor="#ee9d45" />
        </linearGradient>
      </defs>
      <ellipse cx={150} cy={312} rx={126} ry={14} className={s.ground} />
      <g className={s.body} key={`b${beat}`} data-hit={beat >= 0 || undefined}>
        <path d="M46 186v76a104 40 0 0 0 208 0v-76Z" fill="url(#rushdrag-shell)" />
        {steel((fill) => (
          <path d="M46 256a104 40 0 0 0 208 0v12a104 40 0 0 1 -208 0Z" fill={fill} />
        ))}
        {LUGS.map((x) => {
          const y = 204 + Math.sin(((x - 46) / 208) * Math.PI) * 36;
          return (
            <g key={x}>
              {steel((fill) => (
                <rect x={x - 5.5} y={y} width={11} height={54} rx={5} fill={fill} stroke="#0d4f94" strokeWidth={1.4} />
              ))}
              <circle cx={x} cy={y + 9} r={2.6} fill="#0d4f94" />
            </g>
          );
        })}
        {steel((fill) => (
          <path d="M46 180v13a104 40 0 0 0 208 0v-13Z" fill={fill} />
        ))}
        {steel((fill) => (
          <ellipse cx={150} cy={180} rx={104} ry={40} fill={fill} />
        ))}
        <ellipse cx={150} cy={180} rx={94} ry={34.5} fill="#fff" />
        <ellipse cx={150} cy={180} rx={94} ry={34.5} fill="url(#rushdrag-skin)" />
        <path d="M63 170a94 35 0 0 1 95 -24" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" />
        <g className={s.wave} key={`w${beat}`} data-hit={beat >= 0 || undefined}>
          {[0, 1, 2].map((i) => (
            <ellipse key={i} cx={150} cy={181} rx={26 + i * 19} ry={9.5 + i * 7} style={{ "--i": i } as CSSProperties} />
          ))}
        </g>
      </g>
      {stick("right")}
      {stick("left")}
      {(way === "rush" || way === "drag") && (
        <g className={s.arrows} data-way={way} transform={way === "rush" ? "translate(262 226)" : "translate(38 226) scale(-1 1)"}>
          {[0, 1, 2].map((i) => (
            <path key={i} d={`M${i * 14 - 14} -17l15 17l-15 17`} style={{ "--i": i } as CSSProperties} />
          ))}
        </g>
      )}
    </svg>
  );
}
