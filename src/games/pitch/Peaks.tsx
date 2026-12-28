import b from "@/games/kit/Backdrop.module.css";
import s from "./Pitch.module.css";

/** A mountain: its foot, its peak, and where the snow ends on both sides. */
function Peak({ x, y, half, near = false }: { x: number; y: number; half: number; near?: boolean }) {
  const slope = (200 - y) / half;
  const snow = 34;
  const w = snow / slope;
  return (
    <g>
      <path d={`M${x - half} 200L${x} ${y}L${x + half} 200Z`} className={near ? s.near : s.far} />
      <path d={`M${x} ${y}L${x + half} 200H${x + half * 0.24}L${x - half * 0.06} ${y + (200 - y) * 0.52}L${x + half * 0.1} ${y + (200 - y) * 0.3}Z`} className={s.dim} />
      <path d={`M${x} ${y}L${x + w} ${y + snow}L${x + w * 0.42} ${y + snow * 0.72}L${x + w * 0.06} ${y + snow * 1.12}L${x - w * 0.36} ${y + snow * 0.76}L${x - w} ${y + snow}Z`} className={s.snow} data-near={near || undefined} />
    </g>
  );
}

const CLOUD = "M-34 10h70a11 11 0 0 0 1-22a16 16 0 0 0-24-9a21 21 0 0 0-38 6a13 13 0 0 0-9 25Z";

/** High and low: snowy peaks, a valley, and the sun on its way up between them. */
export function Peaks() {
  return (
    <span className={`${b.scene} ${s.peaks}`} aria-hidden>
      <svg className={b.ground} viewBox="0 0 400 200" preserveAspectRatio="xMidYMax meet">
        <g className={s.sunrise}>
          <circle cx={246} cy={64} r={82} className={s.sun} opacity={0.2} />
          <circle cx={246} cy={64} r={60} className={s.sun} opacity={0.3} />
          <circle cx={246} cy={64} r={40} className={s.sun} />
        </g>
        {([[58, -104, 1], [338, -140, 0.86], [126, -214, 0.8], [66, -330, 0.9], [-70, -40, 1.1], [474, -66, 1.2]] as const).map(([x, y, size]) => (
          <path key={x} d={CLOUD} transform={`translate(${x} ${y}) scale(${size})`} className={s.cloud} />
        ))}
        <Peak x={156} y={34} half={128} />
        <Peak x={330} y={22} half={140} />
        <Peak x={-40} y={24} half={130} />
        <Peak x={500} y={46} half={120} />
        <Peak x={52} y={64} half={118} near />
        <Peak x={404} y={76} half={112} near />
        <Peak x={-150} y={70} half={120} near />
        <Peak x={570} y={64} half={120} near />
        <path d="M-320 210V172Q-160 150-20 166T200 158T420 168T720 160V210Z" className={s.hill} />
        <path d="M-320 172Q-160 150-20 166T200 158T420 168T720 160" className={s.ridge} />
      </svg>
    </span>
  );
}
