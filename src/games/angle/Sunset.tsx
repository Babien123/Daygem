import b from "@/games/kit/Backdrop.module.css";
import s from "./Angle.module.css";

const CLOUD = "M-52 16H54a17 17 0 0 0 2-34a25 25 0 0 0-37-14a32 32 0 0 0-59 10a20 20 0 0 0-12 38Z";
const GLINT = "M0-9Q1.4-1.4 9 0Q1.4 1.4 0 9Q-1.4 1.4-9 0Q-1.4-1.4 0-9Z";

/** The dial is the evening sun over a sea of clouds. No rays, birds or rows: nothing here to measure an angle against. */
export function Sunset() {
  return (
    <span className={b.scene} aria-hidden>
      <svg className={b.all} viewBox="-2 -2 104 104">
        <circle cx={50} cy={50} r={68} className={s.halo} />
        <circle cx={50} cy={50} r={58} className={s.halo} />
      </svg>
      <svg className={b.ground} viewBox="0 0 400 200" preserveAspectRatio="xMidYMax meet">
        {([[22, -158, 0.8], [366, -222, 1], [-66, -96, 1.2], [470, -120, 1.1], [-190, -170, 1], [586, -176, 1.2]] as const).map(([x, y, size]) => (
          <path key={x} d={CLOUD} transform={`translate(${x} ${y}) scale(${size})`} className={s.wisp} />
        ))}
        {([[52, -232, 1], [346, -166, 0.8], [-24, -152, 1.1], [430, -168, 1], [-130, -90, 0.8], [530, -84, 1]] as const).map(([x, y, size]) => (
          <path key={x} d={GLINT} transform={`translate(${x} ${y}) scale(${size})`} className={s.glint} />
        ))}
        {([["far", 126, [-206, -84, 22, 136, 262, 384, 492, 606], 1.7], ["mid", 156, [-160, -20, 84, 214, 330, 446, 566], 1.6], ["near", 186, [-230, -98, 40, 158, 290, 414, 520, 640], 1.5]] as const).map(([depth, y, xs, size], row) => (
          <g key={depth} className={s.bank} data-depth={depth}>
            {xs.map((x, i) => (
              <path key={x} d={CLOUD} transform={`translate(${x} ${y + ((i * 7 + row * 5) % 4) * 7}) scale(${i % 2 ? -size : size} ${size})`} />
            ))}
            <path d={`M-320 ${y + 20}H720V230H-320Z`} />
          </g>
        ))}
      </svg>
    </span>
  );
}
