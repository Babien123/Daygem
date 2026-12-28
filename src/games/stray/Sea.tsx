import s from "./Stray.module.css";

/** A strand of kelp: a band that sways from side to side and gets thinner toward the top. */
function kelp(x: number, tall: number, wide: number, phase: number) {
  const side = (dir: 1 | -1) => {
    const pts: string[] = [];
    for (let i = 0; i <= 12; i++) {
      const up = dir === 1 ? i / 12 : 1 - i / 12;
      const mid = x + Math.sin(up * 5 + phase) * wide * 0.5 * (0.4 + up);
      const half = (wide / 2) * (1 - up * 0.9) * (1 + 0.3 * Math.sin(up * 26));
      pts.push(`${(mid + dir * half).toFixed(1)} ${(124 - up * tall).toFixed(1)}`);
    }
    return pts.join(" L");
  };
  return `M${side(1)} L${side(-1)} Z`;
}
const BACK = [kelp(34, 92, 19, 0.4), kelp(72, 60, 16, 2), kelp(326, 72, 18, 1.2), kelp(366, 106, 20, 3)];
const FRONT = [kelp(14, 66, 22, 1.6), kelp(52, 44, 17, 0), kelp(346, 50, 18, 2.4), kelp(386, 74, 22, 0.6)];

/** The sea the shoal swims in: light from above, kelp and sand at the bottom, bubbles. In a whirl also the water that turns. */
export function Sea({ spin }: { spin: number | null }) {
  return (
    <div className={s.sea} aria-hidden>
      <svg viewBox="0 0 400 400" className={s.rays} preserveAspectRatio="none">
        <defs>
          <linearGradient id="stray-ray" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="340">
            <stop offset="0" stopColor="#8fe0ff" stopOpacity="0.5" />
            <stop offset="1" stopColor="#8fe0ff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path fill="url(#stray-ray)" d="M40 0 H96 L30 400 H-60 Z M210 0 H238 L214 400 H158 Z M330 0 H384 L430 400 H330 Z" />
        <path fill="url(#stray-ray)" d="M130 0 H172 L128 400 H52 Z M270 0 H300 L300 400 H248 Z" />
      </svg>
      {spin !== null && (
        <svg viewBox="-50 -50 100 100" className={s.whirl} data-back={spin < 0 || undefined}>
          {[0, 120, 240].map((a) => (
            <path key={a} transform={`rotate(${a}) scale(${spin < 0 ? 1 : -1} 1)`} d="M8 0 C14 14 -4 25 -20 16 C-38 5 -34 -26 -8 -36" />
          ))}
        </svg>
      )}
      <svg viewBox="0 0 400 124" className={s.floor} preserveAspectRatio="xMidYMax slice">
        <g className={s.kelp}>
          {BACK.map((d) => (
            <path key={d} d={d} fill="#0d80b4" />
          ))}
        </g>
        <path d="M0 124 V98 Q60 82 130 98 T270 100 T400 92 V124 Z" fill="#0a5b9f" />
        <g className={s.kelp} data-front>
          {FRONT.map((d) => (
            <path key={d} d={d} fill="#12a5b4" />
          ))}
        </g>
        <path d="M0 124 V110 Q90 98 190 112 T400 108 V124 Z" fill="#094b87" />
      </svg>
      {[0, 1, 2, 3, 4].map((i) => (
        <i key={i} className={s.bubble} />
      ))}
    </div>
  );
}

/** A dart of folded paper, as on the cover: one wing in the light, one in the shade, and a short wake. */
export function Dart() {
  return (
    <>
      <path className={s.wake} d="M-5 0 H-9.4" />
      <path className={s.edge} d="M5.5 0 L-4.2 -4 L-1.9 0 L-4.2 4 Z" />
      <path className={s.shade} d="M5.5 0 L-1.9 0 L-4.2 4 Z" />
      <path className={s.light} d="M5.5 0 L-4.2 -4 L-1.9 0 Z" />
    </>
  );
}
