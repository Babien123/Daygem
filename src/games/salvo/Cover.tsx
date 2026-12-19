/** Card art: dark waters, a burning hit and a revealed ship. */
export function SalvoCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <defs>
        <radialGradient id="svF" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#ffd59a" /><stop offset="0.5" stopColor="#f08a5d" /><stop offset="1" stopColor="#f08a5d" stopOpacity="0" /></radialGradient>
      </defs>
      {Array.from({ length: 36 }, (_, i) => (
        <rect key={i} x={38 + (i % 6) * 14.5} y={7 + Math.floor(i / 6) * 14.5} width="13" height="13" rx="2.5" fill="#16202c" />
      ))}
      <rect x={38 + 1 * 14.5 + 2} y={7 + 4 * 14.5 + 3} width={14.5 * 3 - 4} height="8" rx="4" fill="#5b6884" />
      <circle cx={38 + 4 * 14.5 + 6.5} cy={7 + 1 * 14.5 + 6.5} r="9" fill="url(#svF)" />
      <circle cx={38 + 4 * 14.5 + 6.5} cy={7 + 1 * 14.5 + 6.5} r="3" fill="#fff3d6" />
      {[[1, 1], [2, 3], [5, 2], [0, 5]].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={38 + x! * 14.5 + 6.5} cy={7 + y! * 14.5 + 6.5} r="3" fill="none" stroke="#6f8fb0" strokeWidth="1.2" />
      ))}
    </svg>
  );
}
