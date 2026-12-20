import { gearPath, radiusOf } from "./logic";

/** Card art: a purple motor gear driving a grey idler and the gold gear. */
export function GearsCover() {
  const g = [
    { x: 46, y: 56, t: 14, c: "#6f5fd9", ph: 0 },
    { x: 46 + radiusOf(14) + radiusOf(10), y: 56, t: 10, c: "#3b414b", ph: 18 },
    { x: 46 + radiusOf(14) + 2 * radiusOf(10) + radiusOf(16), y: 56, t: 16, c: "#e2b955", ph: 11.25 },
  ];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {g.map((x, i) => (
        <g key={i} transform={`translate(${x.x} ${x.y}) rotate(${x.ph})`}>
          <path d={gearPath(x.t)} fill={x.c} stroke="#0b0c10" strokeWidth="0.7" />
          <circle r={radiusOf(x.t) * 0.55} fill="#0b0c10" opacity="0.35" />
          <circle r="2.4" fill="#8b929e" stroke="#0b0c10" strokeWidth="0.6" />
        </g>
      ))}
      <path d="M 30 33 A 21 21 0 0 1 62 33" fill="none" stroke="#b9adff" strokeWidth="2" strokeLinecap="round" />
      <polygon points="66,37 59,35 64,30" fill="#b9adff" />
      <path d="M 134 33 A 24 24 0 0 0 100 30" fill="none" stroke="#f0c866" strokeWidth="2" strokeLinecap="round" strokeDasharray="3 2.5" />
      <polygon points="96,34 98,27 104,32" fill="#f0c866" />
    </svg>
  );
}
