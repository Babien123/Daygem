/** Card art: coloured note tiles standing on a staircase that climbs to the right. */
export function StairsCover() {
  const tiles = ["#5fc8f0", "#f4b860", "#a58cff", "#ec6fd6", "#7fe0c4"];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {tiles.map((c, i) => {
        const x = 16 + i * 26;
        const base = 88 - i * 9;
        return (
          <g key={c}>
            <rect x={x} y={base} width="26" height={100 - base} fill="rgba(255,255,255,0.07)" />
            <line x1={x} x2={x + 26} y1={base} y2={base} stroke="rgba(255,255,255,0.18)" />
            <rect x={x + 2} y={base - 34} width="22" height="32" rx="5" fill="#1f1f26" stroke={i === 3 ? c : "rgba(255,255,255,0.14)"} strokeWidth={i === 3 ? 1.6 : 1} />
            <rect x={x + 2} y={base - 34} width="22" height="3" rx="1.5" fill={c} />
            {[0, 1, 2].map((b) => (
              <rect key={b} x={x + 8 + b * 4} y={base - 22 - (b === 1 ? 3 : 0)} width="2" height={b === 1 ? 12 : 6} rx="1" fill={c} />
            ))}
          </g>
        );
      })}
    </svg>
  );
}
