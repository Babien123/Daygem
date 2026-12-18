/** Card art: a little pipe board, half of it already flowing. */
export function PipesCover() {
  // [x, y, path, lit]
  const tiles: [number, number, string, boolean][] = [
    [0, 0, "M10 10 H20 M10 10 V20", true],
    [1, 0, "M0 10 H20", true],
    [2, 0, "M0 10 H10 V20", true],
    [0, 1, "M10 0 V20", true],
    [1, 1, "M10 10 H20 M10 10 V20", false],
    [2, 1, "M10 0 V10 H0", true],
    [0, 2, "M10 0 V10 H20", true],
    [1, 2, "M0 10 H10 V0", false],
    [2, 2, "M10 10 H0", false],
  ];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect x="47" y="17" width="66" height="66" rx="6" fill="#141419" stroke="rgba(255,255,255,0.08)" />
      <g transform="translate(50 20)">
        {tiles.map(([x, y, d, on], i) => (
          <g key={i} transform={`translate(${x * 20} ${y * 20})`}>
            <path d={d} fill="none" stroke="#050507" strokeWidth="7" />
            <path d={d} fill="none" stroke={on ? "#6cc2c9" : "#3b3b46"} strokeWidth="3.6" />
          </g>
        ))}
        <circle cx="10" cy="10" r="5" fill="#6cc2c9" stroke="#050507" strokeWidth="1.5" />
        <circle cx="50" cy="50" r="4.5" fill="#24242c" stroke="#3b3b46" strokeWidth="1.5" />
        <circle cx="50" cy="30" r="4.5" fill="#e8fdff" stroke="#b4f0f4" strokeWidth="1.5" />
      </g>
    </svg>
  );
}
