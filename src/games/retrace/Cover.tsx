/** Card art: a 4 × 4 dot grid with a glowing path half drawn and a dashed finger trail. */
export function RetraceCover() {
  const at = (i: number) => ({ x: 44 + (i % 4) * 24, y: 14 + Math.floor(i / 4) * 24 });
  const path = [12, 9, 5, 2, 7, 10];
  const pts = path.map((i) => `${at(i).x},${at(i).y}`).join(" ");
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <defs>
        <linearGradient id="retrace-cover-ink" gradientUnits="userSpaceOnUse" x1="40" y1="10" x2="120" y2="90">
          <stop offset="0" stopColor="#e3b5f0" />
          <stop offset="1" stopColor="#a98bff" />
        </linearGradient>
      </defs>
      <polyline points={pts} fill="none" stroke="#c98bd9" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" opacity="0.2" />
      <polyline points={pts} fill="none" stroke="url(#retrace-cover-ink)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <line x1={at(10).x} y1={at(10).y} x2={at(10).x + 14} y2={at(10).y + 16} stroke="#c98bd9" strokeWidth="2" strokeDasharray="2 2.5" strokeLinecap="round" opacity="0.7" />
      {Array.from({ length: 16 }, (_, i) => {
        const p = at(i);
        const on = path.includes(i);
        return <circle key={i} cx={p.x} cy={p.y} r={on ? 4.2 : 3} fill={on ? "#e3b5f0" : "#2a2a31"} stroke={on ? "#fff" : "#44444c"} strokeWidth="1" />;
      })}
    </svg>
  );
}
