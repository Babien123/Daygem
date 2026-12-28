import b from "@/games/kit/Backdrop.module.css";
import s from "./Dropout.module.css";

/** The wall the loudspeakers hang on: bricks, lit from below by two lamps on the floor. */
export function Club() {
  return (
    <span className={b.scene} aria-hidden>
      <svg className={b.all}>
        <defs>
          <pattern id="dropout-bricks" width={116} height={64} patternUnits="userSpaceOnUse">
            <path d="M4 2h50q3 0 3 3v22q0 3-3 3H4q-3 0-3-3V5q0-3 3-3ZM62 2h50q3 0 3 3v22q0 3-3 3H62q-3 0-3-3V5q0-3 3-3ZM33 34h50q3 0 3 3v22q0 3-3 3H33q-3 0-3-3V37q0-3 3-3ZM0 34h25q3 0 3 3v22q0 3-3 3H0ZM116 34H91q-3 0-3 3v22q0 3 3 3h25Z" className={s.brick} />
            <path d="M62 2h50q3 0 3 3v22q0 3-3 3H62q-3 0-3-3V5q0-3 3-3Z" className={s.brick} />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#dropout-bricks)" />
      </svg>
      <svg className={b.ground} viewBox="0 0 400 200" preserveAspectRatio="xMidYMax meet">
        <path d="M22 184L-90-420H190ZM-130 184L-300-420H-10Z" className={s.up} />
        <path d="M378 184L490-420H210ZM530 184L700-420H410Z" className={s.up} data-n="1" />
        <path d="M-320 186H720V212H-320Z" className={s.floor} />
        <path d="M-320 186H720" className={s.skirting} />
        {[22, 378, -130, 530].map((x) => (
          <g key={x} transform={`translate(${x} 190)`}>
            <path d="M-15 0L-11-13H11L15 0Z" className={s.lamp} />
            <ellipse cy={-13} rx={11} ry={3.4} className={s.bulb} data-n={x > 200 ? 1 : 0} />
          </g>
        ))}
      </svg>
    </span>
  );
}
