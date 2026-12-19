/** Card art: a jammed 6×6 lot with the gem block heading for the exit. */
export function GridlockCover() {
  const u = 13;
  const x0 = 41;
  const y0 = 11;
  const blocks: [number, number, number, number, string][] = [
    [0, 2, 2, 1, "#7fc4a6"],
    [2, 1, 1, 3, "#9fc0f2"],
    [4, 0, 1, 2, "#f2b07a"],
    [4, 3, 1, 2, "#b9a7f5"],
    [0, 0, 2, 1, "#f2a0b4"],
    [3, 5, 3, 1, "#f0d77a"],
    [0, 4, 1, 2, "#8fd0c7"],
    [5, 1, 1, 3, "#d4b48c"],
  ];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect x={x0 - 3} y={y0 - 3} width={u * 6 + 6} height={u * 6 + 6} rx="7" fill="#121417" stroke="rgba(255,255,255,0.1)" />
      <rect x={x0 + u * 6} y={y0 + u * 2 + 2} width="8" height={u - 4} fill="#121417" />
      <text x={x0 + u * 6 + 10} y={y0 + u * 2 + 10} fontSize="10" fontWeight="800" fill="#7fc4a6" fontFamily="system-ui, sans-serif">
        ›
      </text>
      {blocks.map(([c, r, w, h, fill], i) => (
        <rect key={i} x={x0 + c * u + 1.5} y={y0 + r * u + 1.5} width={w * u - 3} height={h * u - 3} rx="3.5" fill={fill} />
      ))}
      <path d={`M${x0 + 10} ${y0 + 2 * u + 4.5}h6l2.4 3-5.4 6-5.4-6z`} fill="#e9fff5" />
    </svg>
  );
}
