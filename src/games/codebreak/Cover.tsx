/** Card art: three guesses with their feedback pegs and the hidden code. */
export function CodebreakCover() {
  const C = ["#ef6b6b", "#f2a25c", "#f0d264", "#6fd08c", "#6aa6f5", "#b48cf2"];
  const rows: [number[], number, number][] = [
    [[0, 1, 2, 3], 1, 1],
    [[4, 2, 0, 5], 2, 1],
    [[4, 3, 0, 1], 4, 0],
  ];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect x="38" y="8" width="84" height="20" rx="6" fill="#1a1c20" stroke="rgba(127,196,166,0.6)" />
      {[4, 3, 0, 1].map((c, i) => (
        <circle key={i} cx={52 + i * 15} cy="18" r="5.5" fill={C[c]} />
      ))}
      {rows.map(([g, ex, nr], r) => (
        <g key={r} transform={`translate(0 ${36 + r * 20})`}>
          {g.map((c, i) => (
            <circle key={i} cx={52 + i * 15} cy="8" r="5.5" fill={C[c]} />
          ))}
          {[0, 1, 2, 3].map((j) => (
            <circle key={j} cx={116 + (j % 2) * 7} cy={4.5 + Math.floor(j / 2) * 7} r="2.6" fill={j < ex ? "#7fc4a6" : "none"} stroke={j >= ex && j < ex + nr ? "#f4f4f6" : j < ex ? "none" : "#2a2c32"} strokeWidth="1.3" />
          ))}
        </g>
      ))}
    </svg>
  );
}
