/** Card art: a rover on a grid with its dotted route turning left and right to a gold flag. */
export function RoverCover() {
  const S = 16;
  const ox = 32;
  const oy = 6;
  const cells = [];
  for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) cells.push(<rect key={`${x}${y}`} x={ox + x * S + 1} y={oy + y * S + 1} width={S - 2} height={S - 2} rx={2.5} fill={(x + y) % 2 ? "#1b1b22" : "#18181e"} stroke="#26262e" strokeWidth="0.6" />);
  const c = (x: number, y: number) => `${ox + (x + 0.5) * S},${oy + (y + 0.5) * S}`;
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {cells}
      <polyline points={[c(1, 4), c(1, 2), c(3, 2), c(3, 0), c(5, 0)].join(" ")} fill="none" stroke="#6cc2c9" strokeWidth="2.2" strokeDasharray="3 3" strokeLinecap="round" strokeLinejoin="round" />
      <rect x={ox + 5 * S + 2} y={oy + 2} width={S - 4} height={S - 4} rx={2.5} fill="#4fbf8b" fillOpacity="0.35" stroke="#4fbf8b" strokeWidth="1.2" />
      <g transform={`translate(${ox + 1.5 * S} ${oy + 4.5 * S}) scale(0.85)`}>
        <rect x="-6.5" y="-5" width="13" height="12" rx="3" fill="#ecebf3" stroke="#0b0b0f" strokeWidth="0.8" />
        <rect x="-8.6" y="-4" width="2.4" height="4.6" rx="1" fill="#2a2a33" />
        <rect x="6.2" y="-4" width="2.4" height="4.6" rx="1" fill="#2a2a33" />
        <rect x="-8.6" y="1.6" width="2.4" height="4.6" rx="1" fill="#2a2a33" />
        <rect x="6.2" y="1.6" width="2.4" height="4.6" rx="1" fill="#2a2a33" />
        <path d="M0 -9.4 L4.6 -3.4 L-4.6 -3.4 Z" fill="#f0c866" stroke="#0b0b0f" strokeWidth="0.6" />
        <circle cx="0" cy="2" r="2.1" fill="#6cc2c9" />
      </g>
    </svg>
  );
}
