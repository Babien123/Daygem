/** Card art: a Schulte grid with 1–3 found and 4 highlighted next. */
export function CountUpCover() {
  const nums = [7, 2, 9, 4, 1, 6, 3, 8, 5];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {nums.map((n, i) => {
        const x = 44 + (i % 3) * 25;
        const y = 12 + Math.floor(i / 3) * 26;
        const done = n <= 3;
        return (
          <g key={n}>
            <rect x={x} y={y} width="22" height="22" rx="4" fill={done ? "#2b1714" : n === 4 ? "#3a1f1a" : "#1b1b21"} stroke={n === 4 ? "#e07a6a" : "#2c2c33"} strokeWidth={n === 4 ? 1.6 : 1} />
            <text x={x + 11} y={y + 16} textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="700" fontSize="13" fill={done ? "#7a4a42" : n === 4 ? "#ffb3a6" : "#e8e8ec"}>
              {n}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
