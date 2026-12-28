import { DEG, TICKS } from "./logic";
import s from "./Safe.module.css";

/** The edge of the grip, with notches for the fingers. */
const KNOB = `${Array.from({ length: 36 }, (_, i) => {
  const r = i % 2 ? 41 : 46;
  const a = (i * Math.PI) / 18;
  return `${i ? "L" : "M"}${(r * Math.sin(a)).toFixed(1)} ${(-r * Math.cos(a)).toFixed(1)}`;
}).join(" ")} Z`;

/** The numbers, the ticks and the light on the face. Drawn once: a turn only moves them. */
const FACE = (
  <>
    <circle r="95" fill="url(#safe-face)" />
    {Array.from({ length: TICKS }, (_, t) => {
      const major = t % 10 === 0;
      const mid = t % 5 === 0;
      return (
        <line
          key={t}
          x1="0"
          y1={-91}
          x2="0"
          y2={major ? -75 : mid ? -79 : -84}
          stroke={major ? "#ffd04a" : "#fff"}
          strokeOpacity={major ? 1 : mid ? 0.95 : 0.6}
          strokeWidth={major ? 4 : mid ? 2.6 : 1.8}
          strokeLinecap="round"
          transform={`rotate(${t * DEG})`}
        />
      );
    })}
    {[0, 10, 20, 30, 40, 50].map((t) => (
      <text key={t} x="0" y="-61" transform={`rotate(${t * DEG})`} textAnchor="middle" dominantBaseline="central" className={s.num}>
        {t}
      </text>
    ))}
  </>
);
/** The grip, with a gold bar that points at 0. */
const GRIP = (
  <>
    <circle cy="4" r="45" fill="#0f3494" opacity="0.7" />
    {["#f3f8ff", "url(#safe-knob)"].map((paint) => <path key={paint} d={KNOB} fill={paint} stroke={paint} strokeWidth="3" strokeLinejoin="round" />)}
    <circle r="33" fill="#4f8bf5" />
    <circle r="33" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="1.5" />
    <rect x="-8" y="-37" width="16" height="74" rx="8" fill="#a34d02" transform="translate(0 3)" />
    <rect x="-8" y="-37" width="16" height="74" rx="8" fill="url(#safe-gold)" />
    <rect x="-4.5" y="-32" width="3.5" height="54" rx="1.7" fill="#fff" opacity="0.65" />
  </>
);
const VIEW = "-112 -118 224 230";

/**
 * The dial: a steel ring, a blue face with sixty ticks that turns, and the gold pointer that stands still. Three drawings on top
 * of each other, so the browser turns a finished picture of the face instead of painting the whole dial again every frame.
 */
export function Dial({ rot, ms, marks, stopped }: { rot: number; ms: number; marks: { t: number; tone: string }[]; stopped: boolean }) {
  return (
    <div className={s.dial} aria-hidden>
      <svg viewBox={VIEW}>
        <defs>
          {/* Shade over flat light steel: phones that force dark pages turn the light end of a gradient black. */}
          <linearGradient id="safe-rim" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#6fa6fb" stopOpacity="0" />
            <stop offset="0.45" stopColor="#6fa6fb" stopOpacity="0.8" />
            <stop offset="1" stopColor="#3a72e0" />
          </linearGradient>
          <radialGradient id="safe-face" cx="0.5" cy="0.32" r="0.75">
            <stop offset="0" stopColor="#3f86ff" />
            <stop offset="1" stopColor="#173fae" />
          </radialGradient>
          <linearGradient id="safe-knob" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7fadfa" stopOpacity="0" />
            <stop offset="0.5" stopColor="#7fadfa" stopOpacity="0.62" />
            <stop offset="1" stopColor="#5b8cec" />
          </linearGradient>
          <linearGradient id="safe-gold" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#ffca45" />
            <stop offset="0.5" stopColor="#ffbe2b" />
            <stop offset="1" stopColor="#e27d08" />
          </linearGradient>
        </defs>
        <circle cy="5" r="107" fill="#123a9a" />
        {["#e4f1ff", "url(#safe-rim)"].map((paint) => <circle key={paint} r="107" fill={paint} />)}
        <circle r="98" fill="#0f3494" />
      </svg>
      <svg viewBox={VIEW} className={s.face} style={{ transform: `rotate(${rot}deg)`, transitionDuration: `${ms}ms` }}>
        {FACE}
        {marks.map((m, i) => (
          <g key={`${m.t}-${i}`} transform={`rotate(${m.t * DEG})`}>
            <g className={s.mark}>
              <circle cx="0" cy="-101" r="7.6" fill="#fff" />
              <circle cx="0" cy="-101" r="5.2" fill={m.tone === "missed" ? "#f0304f" : "#12b76a"} />
            </g>
          </g>
        ))}
        {GRIP}
      </svg>
      <svg viewBox={VIEW}>
        <g className={s.pointer} data-stopped={stopped || undefined}>
          <circle cx="0" cy="-98" r="16" fill="#ffd04a" className={s.ping} />
          <path d="M0 -84 L-13 -110 Q-14 -115 -9 -115 H9 Q14 -115 13 -110 Z" fill="#a34d02" transform="translate(0 3)" />
          <path d="M0 -84 L-13 -110 Q-14 -115 -9 -115 H9 Q14 -115 13 -110 Z" fill="url(#safe-gold)" stroke="#fff" strokeOpacity="0.75" strokeWidth="1.5" strokeLinejoin="round" />
        </g>
      </svg>
    </div>
  );
}

const Bar = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M0 30 L9 4 H49 L58 30 Z" fill="#f59a0c" />
    <path d="M9 4 L14 0 H44 L49 4 Z" fill="#fff1b0" />
    <path d="M4 26 L11 6 H47 L54 26 Z" fill="#ffc93a" />
    <path d="M14 11 H40" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
    <path d="M0 30 H58 V33 H0 Z" fill="#a34d02" />
  </g>
);
const Stone = ({ x, y, c, size = 1 }: { x: number; y: number; c: readonly [string, string, string]; size?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path d="M10 0 H34 L44 14 L22 42 L0 14 Z" fill={c[1]} />
    <path d="M10 0 H34 L30 14 H14 Z" fill="#fff" opacity="0.85" />
    <path d="M0 14 H14 L22 42 Z M44 14 H30 L22 42 Z" fill={c[2]} />
    <path d="M14 14 H30 L22 42 Z" fill={c[0]} />
    <path d="M10 0 H34 L44 14 L22 42 L0 14 Z" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" opacity="0.8" />
  </g>
);

/** What is behind the door: gold, stones, and light that turns once the door is open. */
export const Treasure = () => (
  <>
    <svg viewBox="0 0 200 200" className={`${s.treasure} ${s.rays}`} opacity="0.5">
      {Array.from({ length: 14 }, (_, i) => (
        <path key={i} d="M100 118 L92 -40 H108 Z" fill="#ffe27a" transform={`rotate(${(i * 360) / 14} 100 118)`} />
      ))}
    </svg>
    <svg viewBox="0 0 200 200" className={`${s.treasure} ${s.loot}`}>
      <Bar x={12} y={146} />
      <Bar x={71} y={146} />
      <Bar x={130} y={146} />
      <Bar x={41} y={115} />
      <Bar x={101} y={115} />
      <Bar x={71} y={84} />
      <Stone x={77} y={36} c={["#7ff2ff", "#18b8e8", "#0a86c9"]} size={1.05} />
      <Stone x={22} y={92} c={["#ff9fd6", "#f23ba4", "#b0106f"]} size={0.72} />
      <Stone x={146} y={92} c={["#b9ffcf", "#27c97c", "#077045"]} size={0.72} />
    </svg>
  </>
);
