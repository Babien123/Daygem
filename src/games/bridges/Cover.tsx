/** Card art: a few numbered islands joined by single and double bridges. */
export function BridgesCover() {
  const isl: [number, number, number][] = [
    [46, 22, 3], [96, 22, 4], [126, 22, 1], [46, 72, 2], [96, 52, 3], [126, 82, 2], [70, 72, 2],
  ];
  const line = (x1: number, y1: number, x2: number, y2: number, dbl = false, k = 0) =>
    dbl ? (
      <g key={k}>
        <line x1={x1} y1={y1 - 2.5} x2={x2} y2={y2 - 2.5} stroke="#bfe9d6" strokeWidth="2" />
        <line x1={x1} y1={y1 + 2.5} x2={x2} y2={y2 + 2.5} stroke="#bfe9d6" strokeWidth="2" />
      </g>
    ) : (
      <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#bfe9d6" strokeWidth="2" />
    );
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {line(46, 22, 96, 22, true, 1)}
      {line(96, 22, 126, 22, false, 2)}
      {line(46, 22, 46, 72, false, 3)}
      {line(96, 22, 96, 52, false, 4)}
      {line(46, 72, 70, 72, false, 5)}
      <line x1="96" y1="52" x2="96" y2="82" stroke="none" />
      {isl.map(([x, y, n], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="9" fill={i < 2 || i === 3 ? "#7fc4a6" : "#22262a"} stroke={i < 2 || i === 3 ? "#b8f0d6" : "#3a4046"} strokeWidth="1.5" />
          <text x={x} y={y + 3.6} textAnchor="middle" fontSize="10" fontWeight="800" fill={i < 2 || i === 3 ? "#0b2a1e" : "#f4f4f6"} fontFamily="system-ui, sans-serif">
            {n}
          </text>
        </g>
      ))}
    </svg>
  );
}
