import b from "@/games/kit/Backdrop.module.css";
import s from "./RushDrag.module.css";

/** A loudspeaker: a box with a big cone, a small one and a light. */
function Speaker({ x, y, size, flip = false }: { x: number; y: number; size: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -size : size} ${size})`}>
      <rect x={-23} y={-66} width={46} height={66} rx={5} className={s.box} />
      <rect x={-23} y={-66} width={8} height={66} rx={4} className={s.boxLight} />
      {[
        [-23, 16.5],
        [-50, 9],
      ].map(([cy, r]) => (
        <g key={cy}>
          <circle cy={cy} r={r} className={s.hoop} />
          <circle cy={cy} r={r! * 0.74} className={s.cone} />
          <circle cy={cy} r={r! * 0.3} className={s.cap} />
        </g>
      ))}
      <circle cx={16} cy={-60} r={2.2} className={s.on} />
    </g>
  );
}

const LAMPS = [-7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7];

/** The stage the drum is on: a row of coloured lamps, loudspeakers on both sides, and the floor it stands on. */
export function Concert() {
  return (
    <span className={b.scene} aria-hidden>
      <svg className={b.roof}>
        <svg x="50%">
          <g className={s.rig}>
            {LAMPS.map((i) => (
              <path key={i} d={`M${i * 62 - 9} 16L${i * 62 - 52 - i * 34} 640H${i * 62 + 52 - i * 34}L${i * 62 + 9} 16Z`} className={s.ray} data-n={((i % 3) + 3) % 3} />
            ))}
            <path d="M-900 5H900M-900 15H900" className={s.truss} />
            <path d={`M-900 5${"l10 10l10-10".repeat(90)}`} className={s.brace} />
            {LAMPS.map((i) => (
              <g key={i} transform={`translate(${i * 62} 15) rotate(${i * 5})`}>
                <path d="M-6-4h12l4 17h-20Z" className={s.can} />
                <ellipse cy={13} rx={10} ry={3.6} className={s.lens} data-n={((i % 3) + 3) % 3} />
              </g>
            ))}
          </g>
        </svg>
      </svg>
      <svg className={b.ground} viewBox="0 0 400 200" preserveAspectRatio="xMidYMax meet">
        <path d="M-320 210V142H720V210Z" className={s.floor} />
        <path d="M-320 142H720" className={s.edge} />
        <path d="M60 142L-60 210M130 142L70 210M270 142L330 210M340 142L460 210M-10 142L-190 210M410 142L590 210" className={s.boards} />
        <Speaker x={23} y={164} size={1.25} />
        <Speaker x={22} y={81} size={0.92} />
        <Speaker x={377} y={164} size={1.25} flip />
        <Speaker x={378} y={81} size={0.92} flip />
        <Speaker x={-52} y={172} size={1.45} />
        <Speaker x={452} y={172} size={1.45} flip />
        <Speaker x={-138} y={164} size={1.2} />
        <Speaker x={538} y={164} size={1.2} flip />
      </svg>
    </span>
  );
}
