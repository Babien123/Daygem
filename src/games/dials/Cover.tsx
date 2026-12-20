/** Card art: four letter dials, the middle rows reading words. */
export function DialsCover() {
  const cols = [
    ["B", "C", "L", "A", "R"],
    ["E", "O", "A", "I", "U"],
    ["N", "R", "M", "K", "S"],
    ["T", "E", "P", "D", "O"],
  ];
  const lit = [true, true, false];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {cols.map((col, c) => {
        const x = 36 + c * 29;
        return (
          <g key={c}>
            <rect x={x - 12} y="8" width="24" height="84" rx="7" fill="#22242b" stroke="#a8cf6e" strokeOpacity="0.25" />
            {col.map((ch, r) => {
              const row = r - 1;
              const on = row >= 0 && row < 3;
              return (
                <text key={r} x={x} y={18 + r * 18} textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="13" fill={on ? (lit[row] ? "#7ef0b4" : "#f2f0ea") : "#55535f"}>
                  {ch}
                </text>
              );
            })}
          </g>
        );
      })}
      {lit.map((on, i) => (
        <circle key={i} cx="14" cy={31 + i * 18} r="2.6" fill={on ? "#5bd99a" : "#34343d"} />
      ))}
    </svg>
  );
}
