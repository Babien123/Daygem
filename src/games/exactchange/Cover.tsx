/** Card art: two 9 coins beating a pile of 15 + 1 + 1 + 1. */
export function ExactChangeCover() {
  const coin = (x: number, y: number, v: string, r = 15, on = true) => (
    <g key={`${x}-${y}`}>
      <circle cx={x} cy={y} r={r} fill={on ? "#f0c866" : "#3a3842"} stroke={on ? "#b8923c" : "#55525e"} strokeWidth="2" />
      <circle cx={x} cy={y} r={r - 5} fill="none" stroke={on ? "#b8923c" : "#55525e"} strokeOpacity="0.6" />
      <text x={x} y={y + 4.5} textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="13" fill={on ? "#3b2c0c" : "#8c8995"}>{v}</text>
    </g>
  );
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {coin(36, 42, "9")}
      {coin(64, 42, "9")}
      {coin(102, 34, "15", 12, false)}
      {coin(124, 34, "1", 8, false)}
      {coin(124, 52, "1", 8, false)}
      {coin(108, 56, "1", 8, false)}
      <text x="50" y="84" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="14" fill="#f2f0ea">= 18</text>
      <path d="M96 76l24 10M120 76l-24 10" stroke="#e5675f" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
