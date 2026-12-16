/** Card art: a 4x4 board with a winding path through numbered dots. */
export function ThreadCover() {
  const cell = 18;
  const ox = 44;
  const oy = 14;
  const path = [0, 1, 2, 3, 7, 6, 5, 4, 8, 12, 13, 9, 10, 14, 15, 11];
  const pt = (c: number) => `${ox + (c % 4) * cell + cell / 2},${oy + Math.floor(c / 4) * cell + cell / 2}`;
  const nums: [number, number][] = [[0, 1], [7, 2], [13, 3], [11, 4]];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect x={ox} y={oy} width={cell * 4} height={cell * 4} rx="6" fill="#141418" stroke="rgba(255,255,255,0.1)" />
      <polyline points={path.slice(0, 12).map(pt).join(" ")} fill="none" stroke="#8b7cf6" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      {nums.map(([c, n]) => {
        const [x, y] = pt(c).split(",").map(Number);
        return (
          <g key={c}>
            <circle cx={x} cy={y} r="6.5" fill={n <= 3 ? "#a597ff" : "#ecebe6"} />
            <text x={x} y={(y ?? 0) + 3} textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="700" fontSize="8" fill="#121216">{n}</text>
          </g>
        );
      })}
    </svg>
  );
}
