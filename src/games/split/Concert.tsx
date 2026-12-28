import s from "./Split.module.css";

/*
 * The stage the two lanes stand on: a truss of lamps above, a tower of speakers on each side and the crowd along the front. It lies
 * still and is painted in the colours of the room, so a lane that lights up is the only thing that moves. The truss and the crowd are in
 * units of a square in the middle of the edge they belong to, on to both sides for as far as the screen is wide.
 */
const r1 = (n: number) => Math.round(n * 10) / 10;

/** Numbers that look thrown but are the same every time. */
function dice(seed: number) {
  let n = seed;
  return () => {
    n = (n * 16807) % 2147483647;
    return n / 2147483647;
  };
}

const LAMPS = Array.from({ length: 21 }, (_, i) => ({ x: 50 + (i - 10) * 120, turn: Math.max(-26, Math.min(26, (i - 10) * 5)), warm: i % 2 === 0 }));
const LATTICE = `M-1180 44${"l34 -34l34 34".repeat(36)}`;

/** People seen from behind: round heads and shoulders, and some have their hands in the air. */
function crowd(seed: number, step: number, head: number, top: number) {
  const roll = dice(seed);
  let bodies = `M-1000 ${r1(top + head * 2.9)}H1100V140H-1000Z`;
  let arms = "";
  let shine = "";
  for (let x = -1000; x < 1100; x += step * (0.86 + roll() * 0.28)) {
    const y = top + roll() * head;
    bodies += `M${r1(x - head)} ${r1(y)}a${head} ${head} 0 1 1 ${head * 2} 0a${head} ${head} 0 1 1 ${-head * 2} 0ZM${r1(x - head * 2)} 140V${r1(y + head * 2.4)}C${r1(x - head * 2)} ${r1(y + head * 1.1)} ${r1(x - head * 0.9)} ${r1(y + head * 0.8)} ${r1(x)} ${r1(y + head * 0.8)}S${r1(x + head * 2)} ${r1(y + head * 1.1)} ${r1(x + head * 2)} ${r1(y + head * 2.4)}V140Z`;
    shine += `M${r1(x - head * 0.72)} ${r1(y - head * 0.5)}A${head * 0.88} ${head * 0.88} 0 0 1 ${r1(x + head * 0.72)} ${r1(y - head * 0.5)}`;
    const up = roll();
    for (const side of up < 0.16 ? [-1, 1] : up < 0.5 ? [roll() < 0.5 ? -1 : 1] : []) {
      arms += `M${r1(x + side * head * 1.6)} ${r1(y + head * 2)}Q${r1(x + side * head * 2.3)} ${r1(y + head * 0.4)} ${r1(x + side * head * (1.2 + roll() * 0.8))} ${r1(y - head * (1.3 + roll() * 0.8))}`;
    }
  }
  return { bodies, arms, shine };
}
const ROWS = [
  { ...crowd(41, 40, 12, 34), head: 12, color: "#c4285f", rim: "#ff86a8" },
  { ...crowd(17, 52, 16, 62), head: 16, color: "#9a1449", rim: "#e84f7e" },
];

function Tower({ className }: { className: string }) {
  const cone = (y: number, r: number) => (
    <g key={y} transform={`translate(50 ${y})`}>
      <circle r={r + 3} fill="#7f0e3c" />
      <circle r={r} fill="#e04a77" />
      <circle r={r * 0.68} fill="#b01b54" />
      <circle r={r * 0.3} fill="#ff8fae" />
      <path d={`M${r1(-r * 0.8)} ${r1(-r * 0.28)}A${r1(r * 0.85)} ${r1(r * 0.85)} 0 0 1 ${r1(-r * 0.1)} ${r1(-r * 0.84)}`} fill="none" stroke="#ffb7ca" strokeWidth="2.4" strokeLinecap="round" />
    </g>
  );
  return (
    <svg className={`${s.tower} ${className}`} viewBox="0 0 100 250" preserveAspectRatio="xMidYMax meet" aria-hidden>
      {[0, 74, 162].map((y, i) => (
        <g key={y}>
          <rect y={y + 3} width="100" height={i ? 86 : 72} rx="7" fill="#7f0e3c" />
          <rect y={y} width="100" height={i ? 86 : 72} rx="7" fill="#a81850" />
          <rect x="1.5" y={y + 1.5} width="97" height={i ? 83 : 69} rx="6" fill="none" stroke="#f0668d" strokeWidth="2" />
          <path d={`M8 ${y + 8}h.1M92 ${y + 8}h.1M8 ${y + (i ? 78 : 64)}h.1M92 ${y + (i ? 78 : 64)}h.1`} stroke="#ff9db6" strokeWidth="4" strokeLinecap="round" />
        </g>
      ))}
      <g fill="#7f0e3c">
        <rect x="14" y="12" width="72" height="22" rx="5" />
        <path d="M22 17h56M22 23h56M22 29h56" stroke="#ff8fae" strokeWidth="2.4" strokeLinecap="round" />
      </g>
      {[28, 50, 72].map((x) => (
        <g key={x}>
          <circle cx={x} cy="52" r="9" fill="#7f0e3c" />
          <circle cx={x} cy="52" r="6.4" fill="#e04a77" />
          <circle cx={x} cy="52" r="2.6" fill="#ffb7ca" />
        </g>
      ))}
      {cone(117, 32)}
      {cone(205, 32)}
    </svg>
  );
}

export function Concert() {
  return (
    <>
      <svg className={s.truss} viewBox="0 0 100 100" aria-hidden>
        {LAMPS.map(({ x, turn, warm }) => (
          <path key={x} d="M-13 34L-150 1300H150L13 34Z" transform={`translate(${x} 50) rotate(${turn})`} fill={warm ? "#ffd58a" : "#ff9ac6"} opacity="0.16" />
        ))}
        <g fill="none" strokeLinecap="round">
          <path d={`M-1180 10H1280M-1180 44H1280${LATTICE}`} stroke="#8a1040" strokeWidth="9" transform="translate(0 5)" />
          <path d={LATTICE} stroke="#e8567f" strokeWidth="5" />
          <path d="M-1180 10H1280M-1180 44H1280" stroke="#ff9db6" strokeWidth="8" />
        </g>
        {LAMPS.map(({ x, turn, warm }) => (
          <g key={x} transform={`translate(${x} 50) rotate(${turn})`}>
            <path d="M-5 -4H5V10H-5Z" fill="#8a1040" />
            <path d="M-11 6H11L17 36H-17Z" fill="#a81850" />
            <path d="M-11 6H-2L-5 36H-17Z" fill="#e04a77" />
            <ellipse cy="36" rx="17" ry="6" fill={warm ? "#ffe3a6" : "#ffd3e4"} />
          </g>
        ))}
      </svg>
      <Tower className={s.west!} />
      <Tower className={s.east!} />
      <svg className={s.crowd} viewBox="0 0 100 100" aria-hidden>
        {ROWS.map(({ bodies, arms, shine, head, color, rim }) => (
          <g key={color} fill="none" strokeLinecap="round">
            <path d={arms} stroke={color} strokeWidth={head * 0.62} />
            <path d={bodies} fill={color} />
            <path d={shine} stroke={rim} strokeWidth="2.6" />
          </g>
        ))}
      </svg>
    </>
  );
}
