/** Card art: a block shape and its turned twin. */
export function TurnCover() {
  const cells: [number, number][] = [[0, 0], [0, 1], [0, 2], [1, 2], [1, 3]];
  const draw = (fill: string, rot: number, cx: number) => (
    <g transform={`translate(${cx} 50) rotate(${rot}) translate(-9 -18)`}>
      {cells.map(([x, y], i) => (
        <rect key={i} x={x * 9} y={y * 9} width="8.4" height="8.4" rx="1.4" fill={fill} />
      ))}
    </g>
  );
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {draw("#e9e6df", 0, 52)}
      <text x="80" y="55" textAnchor="middle" fontSize="12" fill="#8a8a96">↻</text>
      {draw("#6cc2c9", 110, 108)}
    </svg>
  );
}
