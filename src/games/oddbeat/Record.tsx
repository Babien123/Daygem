import type { ReactNode } from "react";
import { type Drum, DRUMS, type Mutation, type Pattern, STEPS } from "./logic";
import s from "./OddBeat.module.css";

/** The groove each drum is cut into, and its colour. Gold is left for the beat that changed. */
const GROOVE: Record<Drum, number> = { hat: 99, snare: 77, kick: 55 };
export const DRUM_COLOR: Record<Drum, string> = { kick: "#ff62b4", snare: "#35c8f4", hat: "#a5e04a" };
const EDGE: Record<Drum, string> = { kick: "#8c0f58", snare: "#07507e", hat: "#2e6a12" };

/** How far the record has turned when a step comes in under the needle, in degrees. */
export const stepAngle = (step: number) => (step / STEPS) * 360;

/** Where a step lies on the record at rest. The needle is at three o'clock, and the first beat starts under it. */
const at = (step: number, r: number): [number, number] => {
  const a = (-stepAngle(step) * Math.PI) / 180;
  return [120 + Math.cos(a) * r, 120 + Math.sin(a) * r];
};

/** The vinyl. It looks the same whichever way it is turned, so only the beats on it have to move. */
export function Vinyl() {
  return (
    <svg viewBox="0 0 240 240" className={s.vinyl}>
      <defs>
        <radialGradient id="oddbeat-disc">
          <stop offset=".3" stopColor="#4a22ae" />
          <stop offset=".72" stopColor="#5a2cc6" />
          <stop offset=".95" stopColor="#4420a4" />
          <stop offset="1" stopColor="#6d3fe0" />
        </radialGradient>
      </defs>
      {/* The platter under it. */}
      <circle cx={120} cy={120} r={127} className={s.platter} />
      <circle cx={120} cy={120} r={117} fill="url(#oddbeat-disc)" stroke="#c4a6ff" strokeWidth={2} />
      {Array.from({ length: 14 }, (_, i) => (
        <circle key={i} cx={120} cy={120} r={45 + i * 5.4} className={s.groove} opacity={i % 3 ? 0.16 : 0.32} />
      ))}
    </svg>
  );
}

/**
 * One bar of drums pressed into the record, a dot for every hit. It turns once per bar, so each dot passes the needle
 * as it sounds. While you listen it only ever shows the loop as it began: the change is for your ears.
 */
export function Beats({ before, after, mutation, shown }: { before: Pattern; after: Pattern; mutation: Mutation; shown: boolean }) {
  const { drum, from, to } = mutation;
  return (
    <svg viewBox="0 0 240 240" className={s.beats}>
      {/* The marks round the edge of the platter turn with the record. */}
      <circle cx={120} cy={120} r={122.6} className={s.strobe} />
      <defs>
        <radialGradient id="oddbeat-odd">
          <stop offset="0" stopColor="#ffcc3e" />
          <stop offset=".45" stopColor="#ffbe2a" />
          <stop offset="1" stopColor="#f58a14" />
        </radialGradient>
      </defs>
      {DRUMS.map((d) =>
        Array.from({ length: STEPS }, (_, i) => {
          const [x, y] = at(i, GROOVE[d]);
          const odd = shown && d === drum && (i === from || i === to);
          if (odd) return null;
          if (!(shown ? after : before)[d].includes(i)) return <circle key={`${d}${i}`} cx={x} cy={y} r={i % 4 ? 1.6 : 2.4} className={s.empty} />;
          return (
            <g key={`${d}${i}`}>
              <circle cx={x} cy={y} r={9.4} fill={EDGE[d]} />
              <circle cx={x} cy={y} r={7.6} fill={DRUM_COLOR[d]} stroke="#fff" strokeWidth={1.4} />
              <circle cx={x} cy={y} r={2.9} fill="#fff" opacity={0.85} />
            </g>
          );
        }),
      )}
      {shown && from !== null && <Odd at={at(from, GROOVE[drum])} gone />}
      {shown && to !== null && <Odd at={at(to, GROOVE[drum])} />}
    </svg>
  );
}

/** The beat that changed: gold and shining where it is now, a dashed hole where it was. */
function Odd({ at: [x, y], gone }: { at: [number, number]; gone?: boolean }) {
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
      {gone ? (
        <circle r={10} className={s.hole} />
      ) : (
        <g className={s.odd}>
          {Array.from({ length: 10 }, (_, i) => (
            <path key={i} d={`M0 -17V${i % 2 ? -26 : -22}`} transform={`rotate(${i * 36})`} className={s.ray} />
          ))}
          <circle r={13} fill="#8a3c04" />
          <circle r={11.5} fill="url(#oddbeat-odd)" stroke="#fff" strokeWidth={2} />
          <ellipse cx={-3.6} cy={-4.6} rx={4} ry={2.4} fill="#fff" transform="rotate(-30 -3.6 -4.6)" />
        </g>
      )}
    </g>
  );
}

/** The paper label in the middle. It stands still, so what is written on it can be read. */
export function Label({ children }: { children: ReactNode }) {
  return <div className={s.label}>{children}</div>;
}

/** The arm comes down from its corner and holds a frame across all three grooves: a beat sounds as it passes through it. */
export function Tonearm({ playing }: { playing: boolean }) {
  return (
    <svg viewBox="0 0 270 240" className={s.arm} data-playing={playing || undefined}>
      <defs>
        <linearGradient id="oddbeat-arm" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#7385ec" stopOpacity={0} />
          <stop offset="1" stopColor="#7385ec" stopOpacity={0.62} />
        </linearGradient>
      </defs>
      <g className={s.lever}>
        <path d="M252 30V101Q252 120 236 120H233" transform="translate(4 7)" stroke="#1d1573" strokeWidth={8} opacity={0.45} fill="none" strokeLinecap="round" />
        <path d="M252 30V101Q252 120 236 120H233" stroke="#fff" strokeWidth={8} fill="none" strokeLinecap="round" />
        <path d="M252 30V101Q252 120 236 120H233" stroke="url(#oddbeat-arm)" strokeWidth={8} fill="none" strokeLinecap="round" />
        <rect x={160} y={106} width={72} height={28} rx={14} fill="#fff" fillOpacity={0.16} stroke="#8c0f58" strokeWidth={7} />
        <rect x={160} y={106} width={72} height={28} rx={14} fill="none" stroke="#ff62b4" strokeWidth={4.5} />
        <rect x={160} y={105} width={72} height={28} rx={14} fill="none" stroke="#ffd9ee" strokeWidth={1.2} />
      </g>
      <circle cx={252} cy={33} r={16} fill="#261f8c" />
      <circle cx={252} cy={30} r={16} fill="#6d68ff" stroke="#cdd2ff" strokeWidth={2.5} />
      <circle cx={252} cy={30} r={7} fill="url(#oddbeat-arm)" />
    </svg>
  );
}
