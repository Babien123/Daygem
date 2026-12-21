/** Card art: a small grid with a divisor path glowing from corner to corner. */
export function SteppingCover() {
  const cells = [6, 18, 35, 22, 14, 9, 27, 40, 25, 45, 5, 15, 33, 49, 26, 30];
  const route = [0, 1, 5, 9, 10, 11, 15];
  const xy = (i: number) => [44 + (i % 4) * 19 + 8.5, 12 + Math.floor(i / 4) * 19 + 8.5];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <polyline points={route.map((i) => xy(i).join(",")).join(" ")} fill="none" stroke="#f0c866" strokeOpacity="0.5" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      {cells.map((v, i) => {
        const on = route.includes(i);
        const [cx, cy] = xy(i);
        return (
          <g key={i}>
            <rect x={cx! - 8.5} y={cy! - 8.5} width="17" height="17" rx="3.5" fill={on ? "#2c2717" : "#1e1e24"} stroke={i === 15 ? "#8b7cf6" : on ? "#f0c866" : "#33323a"} strokeWidth="1" />
            <text x={cx} y={cy! + 3.2} textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="8.5" fill={on ? "#f0c866" : "#8f8c96"}>{v}</text>
          </g>
        );
      })}
    </svg>
  );
}
