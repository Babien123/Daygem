/** Card art: a grid with 1 tapped and the rest hidden as white tiles. */
export function TrailCover() {
  const tiles = [
    [1, 0, "1"],
    [4, 1, ""],
    [2, 2, ""],
    [6, 0, ""],
    [5, 2, ""],
  ] as const;
  return (
    <svg viewBox="0 0 200 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {tiles.map(([c, r, label], i) => (
        <g key={i} transform={`translate(${30 + c * 20} ${22 + r * 20})`}>
          <rect width="17" height="17" rx="4" fill={label ? "rgba(139,124,246,0.25)" : "#e9e6df"} stroke={label ? "#8b7cf6" : "none"} />
          {label && (
            <text x="8.5" y="12.5" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="700" fontSize="11" fill="#a597ff">
              {label}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}
