import { ECHO_COLORS } from "./logic";

/** Card art: the 3 × 3 grid mid-sequence, one tile lit. */
export function EchoCover() {
  const lit = 5;
  const done = [1, 3];
  return (
    <svg viewBox="0 0 120 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <defs>
        <filter id="echo-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>
      {ECHO_COLORS.map((c, i) => {
        const x = 30 + (i % 3) * 21;
        const y = 19 + Math.floor(i / 3) * 21;
        const on = i === lit;
        return (
          <g key={i}>
            {on && <rect x={x} y={y} width={18} height={18} rx={4} fill={c} filter="url(#echo-glow)" opacity="0.8" />}
            <rect x={x} y={y} width={18} height={18} rx={4} fill={c} fillOpacity={on ? 1 : done.includes(i) ? 0.38 : 0.16} stroke={c} strokeOpacity={0.4} strokeWidth="0.6" />
          </g>
        );
      })}
    </svg>
  );
}
