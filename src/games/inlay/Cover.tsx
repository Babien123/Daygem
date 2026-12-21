/** Card art: a silhouette half filled with cut pieces, one more piece hovering in, turned. */
export function InlayCover() {
  const sil = ["0,0", "1,0", "2,0", "3,0", "0,1", "1,1", "2,1", "3,1", "4,1", "1,2", "2,2", "3,2", "4,2", "2,3", "3,3"];
  const S = 15;
  const ox = 32;
  const oy = 22;
  const piece = (cells: [number, number][], fill: string, dx = ox, dy = oy) =>
    cells.map(([x, y], i) => <rect key={`${fill}${i}`} x={dx + x * S + 1} y={dy + y * S + 1} width={S - 2} height={S - 2} rx={2} fill={fill} />);
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {sil.map((c) => {
        const [x, y] = c.split(",").map(Number) as [number, number];
        return <rect key={c} x={ox + x * S + 1} y={oy + y * S + 1} width={S - 2} height={S - 2} rx={2} fill="#1a1a21" stroke="#2f4f53" strokeWidth="0.8" />;
      })}
      {piece([[0, 0], [1, 0], [0, 1], [1, 1]], "#8f80f5")}
      {piece([[2, 0], [3, 0], [2, 1], [3, 1]].slice(0, 3) as [number, number][], "#4fb6c2")}
      {piece([[1, 2], [2, 2], [2, 3]], "#e0a85a")}
      <g transform="translate(118 30) rotate(18)">
        {piece([[0, 0], [1, 0], [1, 1], [0, 1]].slice(0, 3) as [number, number][], "#d9707f", -15, -10)}
      </g>
      <path d="M 112 52 Q 104 62 98 58" fill="none" stroke="#d9707f" strokeWidth="1.4" strokeDasharray="2.5 2" strokeLinecap="round" />
    </svg>
  );
}
