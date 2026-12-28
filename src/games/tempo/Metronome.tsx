import type { CSSProperties } from "react";
import s from "./Tempo.module.css";

/** A pink metronome with a teal pendulum, like the one on the cover. `lean` is the side the pendulum is on its way to. */
export function Metronome({ lean, ms, snap, lamps, lit, tones, plate }: { lean: number; ms: number; /** a quick push, not a swing */ snap: boolean; lamps: number; lit: number; tones?: string[]; plate: string }) {
  const gap = lamps > 4 ? 22 : 27;
  return (
    <svg className={s.metronome} viewBox="0 0 300 376" preserveAspectRatio="xMidYMax meet" aria-hidden>
      <defs>
        <linearGradient id="tempo-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff9fd6" />
          <stop offset="0.45" stopColor="#f0419f" />
          <stop offset="1" stopColor="#c41a7c" />
        </linearGradient>
        <linearGradient id="tempo-window" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8f3ddb" />
          <stop offset="1" stopColor="#5a1fae" />
        </linearGradient>
        <linearGradient id="tempo-rod" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#86e6e1" />
          <stop offset="0.5" stopColor="#35dcd8" />
          <stop offset="1" stopColor="#0a8f9a" />
        </linearGradient>
      </defs>
      <ellipse cx={150} cy={364} rx={130} ry={10} fill="#4c1090" opacity={0.6} />
      {/* The marks the tip swings along. */}
      {[-30, -24, -18, -12, -6, 0, 6, 12, 18, 24, 30].map((a) => (
        <path key={a} d="M150 26V14" transform={`rotate(${a} 150 282)`} stroke="#eebcff" strokeWidth={a % 12 ? 3 : 5} strokeLinecap="round" opacity={a % 12 ? 0.55 : 0.95} />
      ))}
      <path d="M188 58L204 66L254 304H226Z" fill="#96125e" />
      <path d="M112 58L150 34L188 58L232 304H68Z" fill="url(#tempo-body)" stroke="#ffc4e6" strokeWidth={2.5} strokeLinejoin="round" />
      <path d="M122 72H178L210 288H90Z" fill="url(#tempo-window)" stroke="#a3146a" strokeWidth={3} strokeLinejoin="round" />
      {Array.from({ length: 9 }, (_, i) => (
        <path key={i} d={`M${150 - (i % 2 ? 7 : 12)} ${98 + i * 20}H${150 + (i % 2 ? 7 : 12)}`} stroke="#e3c2ff" strokeWidth={3} strokeLinecap="round" opacity={0.7} />
      ))}
      <g className={s.rod} data-snap={snap || undefined} style={{ "--lean": lean, "--ms": `${Math.round(ms)}ms` } as CSSProperties}>
        <rect x={143} y={36} width={14} height={250} rx={7} fill="#0a5f74" />
        <rect x={145.5} y={36} width={9} height={248} rx={4.5} fill="url(#tempo-rod)" />
        <circle cx={150} cy={36} r={17} fill="#7ff5ee" opacity={0.35} />
        <circle cx={150} cy={36} r={9.5} fill="#eafffe" stroke="#13b9ba" strokeWidth={3} />
        <path d="M126 116H174L167 158H133Z" fill="#067784" stroke="#067784" strokeWidth={10} strokeLinejoin="round" transform="translate(0 5)" />
        <path d="M126 116H174L167 158H133Z" fill="#22cfcd" stroke="#22cfcd" strokeWidth={10} strokeLinejoin="round" />
        <path d="M126 114H174" stroke="#c6fffb" strokeWidth={5} strokeLinecap="round" />
        <circle cx={150} cy={138} r={7} fill="#067784" />
      </g>
      <rect x={36} y={296} width={228} height={66} rx={16} fill="#96125e" />
      <rect x={36} y={292} width={228} height={64} rx={16} fill="url(#tempo-body)" />
      <path d="M50 294H250" stroke="#ffc4e6" strokeWidth={2.5} strokeLinecap="round" />
      <circle cx={150} cy={284} r={9} fill="#ffd9ee" stroke="#a3146a" strokeWidth={2.5} />
      {Array.from({ length: lamps }, (_, i) => (
        <circle key={i} className={s.lamp} data-on={i < lit || undefined} data-now={i === lit - 1 || undefined} data-tone={tones?.[i]} cx={150 + (i - (lamps - 1) / 2) * gap} cy={311} r={7} />
      ))}
      <text className={s.plate} x={150} y={348}>
        {plate}
      </text>
    </svg>
  );
}
