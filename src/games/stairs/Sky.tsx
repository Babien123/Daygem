import b from "@/games/kit/Backdrop.module.css";
import { createRng } from "@/platform/rng";
import s from "./Stairs.module.css";

const r1 = (n: number) => Math.round(n * 10) / 10;

const STARS = (() => {
  const rng = createRng("stairs sky");
  return Array.from({ length: 72 }, () => ({ x: r1(rng.range(-220, 620)), y: r1(rng.range(-400, 90)), r: r1(rng.range(1, 2.6)) }));
})();
const GLINT = "M0-9Q1.4-1.4 9 0Q1.4 1.4 0 9Q-1.4 1.4-9 0Q-1.4-1.4 0-9Z";
const CLOUD = "M-52 16H54a17 17 0 0 0 2-34a25 25 0 0 0-37-14a32 32 0 0 0-59 10a20 20 0 0 0-12 38Z";

/** Where the stairs go: up through the clouds, past the moon and the stars. */
export function Sky() {
  return (
    <span className={b.scene} aria-hidden>
      <svg className={b.roof}>
        <svg x="50%">
          <g className={s.high}>
            <g className={s.moonlight}>
              <circle r={74} className={s.halo} />
              <circle r={56} className={s.halo} />
              <circle r={40} className={s.moon} />
              <path d="M14-37.5A40 40 0 1 1-37 15A46 46 0 0 0 14-37.5Z" className={s.moonShade} />
              <circle cx={-12} cy={-14} r={7} className={s.moonShade} />
              <circle cx={10} cy={-2} r={4.4} className={s.moonShade} />
              <circle cx={-15} cy={8} r={3.6} className={s.moonShade} />
            </g>
          </g>
        </svg>
      </svg>
      <svg className={b.ground} viewBox="0 0 400 200" preserveAspectRatio="xMidYMax meet">
        {STARS.map((o) => (
          <circle key={`${o.x} ${o.y}`} cx={o.x} cy={o.y} r={o.r} className={s.star} />
        ))}
        {([[44, -20, 1], [252, -178, 1.2], [356, -120, 0.8], [140, -300, 1.1], [-60, -100, 1.3], [470, -60, 1]] as const).map(([x, y, size]) => (
          <path key={x} d={GLINT} transform={`translate(${x} ${y}) scale(${size})`} className={s.glint} />
        ))}
        {([[70, 56, 0.95], [214, -30, 0.7], [330, -166, 0.86], [40, -210, 0.7], [-92, 10, 1.3], [486, -110, 1.2], [250, 96, 1.2], [120, 150, 1.6], [-60, 170, 1.6], [340, 170, 1.7], [520, 150, 1.6]] as const).map(([x, y, size]) => (
          <path key={x} d={CLOUD} transform={`translate(${x} ${y}) scale(${size})`} className={s.cloud} />
        ))}
      </svg>
    </span>
  );
}
