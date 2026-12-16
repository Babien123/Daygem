/** Card art: a pulsing circle and a row of beats, some landing on the line. */
export function TempoCover() {
  const dots = [-2, 1, 0, 3, -1, 0, 2, -4];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <circle cx="80" cy="38" r="24" fill="rgba(236,111,214,0.18)" stroke="#ec6fd6" strokeWidth="1.5" />
      <circle cx="80" cy="38" r="31" fill="none" stroke="rgba(236,111,214,0.35)" />
      <circle cx="80" cy="38" r="38" fill="none" stroke="rgba(236,111,214,0.15)" />
      {dots.map((d, i) => (
        <g key={i}>
          <rect x={22 + i * 15} y="76" width="12" height="16" rx="3" fill="#1b1a20" stroke="#2c2b33" />
          <line x1={28 + i * 15} x2={28 + i * 15} y1="79" y2="89" stroke="#55545e" />
          <circle cx={28 + i * 15 + d} cy="84" r="2.6" fill={Math.abs(d) <= 1 ? "#5bd99a" : Math.abs(d) <= 2 ? "#e8b04a" : "#d9534a"} />
        </g>
      ))}
    </svg>
  );
}
