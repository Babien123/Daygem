import { DIAL } from "./logic";
import s from "./TuneUp.module.css";

/** Degrees the knob has turned for a dial position. */
export const turnOf = (dial: number) => (dial / DIAL) * 150;

const point = (deg: number, r: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
};
/** A ring that swells `n` times on its way round. */
const ring = (r: number, swell: number, n: number, steps = 180) => `M${Array.from({ length: steps }, (_, i) => point((i / steps) * 360, r + Math.sin((i / steps) * Math.PI * 2 * n) * swell)).join("L")}Z`;

const RIDGES = ring(117, 4.5, 20, 240);
const SHADE = ring(119, 4.5, 20, 240);
const WAVE = ring(181, 8, 16);
const LEDS = Array.from({ length: 31 }, (_, i) => (i - 15) * 10);

/**
 * A pink knob in a ring of lights, like the one on the cover. Two wavy rings stand for the two notes: white is the reference,
 * pink is yours. They turn at their own steady pace while they sound and never hint at how close you are.
 */
export function Knob({ dial, answer, ref1, mine, still }: { dial: number; /** where it should have been */ answer?: number; ref1: boolean; mine: boolean; /** the two are one */ still: boolean }) {
  const turn = turnOf(dial);
  return (
    <svg className={s.knob} viewBox="-200 -200 400 400">
      <defs>
        <radialGradient id="tuneup-rim" cx="50%" cy="22%" r="85%">
          <stop offset="0" stopColor="#ffabd6" />
          <stop offset="0.4" stopColor="#f0419f" />
          <stop offset="1" stopColor="#b01470" />
        </radialGradient>
        <radialGradient id="tuneup-cap" cx="50%" cy="20%" r="95%">
          <stop offset="0" stopColor="#ffa6d6" />
          <stop offset="0.5" stopColor="#ea3c98" />
          <stop offset="1" stopColor="#c0207c" />
        </radialGradient>
        <linearGradient id="tuneup-bezel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0a7f8c" />
          <stop offset="1" stopColor="#05525f" />
        </linearGradient>
      </defs>
      <g className={s.wave} data-on={ref1 || undefined} data-still={still || undefined}>
        <path d={WAVE} fill="none" stroke="#eafffd" strokeWidth={5} strokeLinejoin="round" />
      </g>
      <g className={`${s.wave} ${s.mine}`} data-on={mine || undefined} data-still={still || undefined}>
        <path d={WAVE} fill="none" stroke="#ff7cc4" strokeWidth={5} strokeLinejoin="round" />
      </g>
      <circle cy={7} r={157} fill="#04434f" opacity={0.7} />
      <circle r={157} fill="url(#tuneup-bezel)" stroke="#8ff0ea" strokeWidth={2.5} strokeOpacity={0.75} />
      {LEDS.map((d) => {
        const on = turn >= 0 ? d >= 0 && d <= turn : d <= 0 && d >= turn;
        const [x, y] = point(d, 141).split(" ");
        return <circle key={d} cx={x} cy={y} r={d ? 5.5 : 7} fill={on ? "#ffe0f1" : "#0b99a2"} stroke={on ? "#ff5fb4" : "none"} strokeWidth={3} />;
      })}
      {answer !== undefined && (
        <g transform={`rotate(${turnOf(answer)})`}>
          <path className={s.target} d="M0 -127L-11 -157H11Z" fill="#ffc02e" stroke="#fff3c9" strokeWidth={3} strokeLinejoin="round" />
        </g>
      )}
      <g transform={`rotate(${turn.toFixed(2)})`}>
        <path d={SHADE} fill="#7d0c52" transform={`rotate(${(-turn).toFixed(2)}) translate(0 9) rotate(${turn.toFixed(2)})`} />
        <path d={RIDGES} fill="#c41a7c" />
      </g>
      <circle r={110} fill="url(#tuneup-rim)" />
      <circle r={92} fill="url(#tuneup-cap)" stroke="#ff9fd2" strokeWidth={2} strokeOpacity={0.8} />
      <g transform={`rotate(${turn.toFixed(2)})`}>
        <path d={answer === undefined ? "M0 -60V-104" : "M0 -97V-105"} stroke="#8f0f5e" strokeWidth={20} strokeLinecap="round" transform="translate(0 3)" />
        <path d={answer === undefined ? "M0 -60V-104" : "M0 -97V-105"} stroke="#fff" strokeWidth={14} strokeLinecap="round" />
      </g>
    </svg>
  );
}
