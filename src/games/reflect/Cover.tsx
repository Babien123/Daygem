/** Card art: a shape, the mirror line, and its reflection half painted. */
export function ReflectCover() {
  const shape: [number, number][] = [[2, 0], [1, 1], [2, 1], [0, 2], [2, 2]];
  const S = 13;
  const cell = (x: number, y: number, fill: string, k: string) => <rect key={k} x={x * S + 0.8} y={y * S + 0.8} width={S - 1.6} height={S - 1.6} rx="2.4" fill={fill} />;
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <g transform="translate(41 30)">
        {Array.from({ length: 18 }, (_, i) => cell(i % 6, Math.floor(i / 6), "#1c1c22", `b${i}`))}
        {shape.map(([x, y], i) => cell(x, y, "#ece9e2", `s${i}`))}
        {shape.slice(0, 3).map(([x, y], i) => cell(5 - x, y, "#6cc2c9", `m${i}`))}
        <rect x={3 * S - 1.2} y="-8" width="2.4" height={3 * S + 16} rx="1.2" fill="#8fe3ea" />
      </g>
    </svg>
  );
}
