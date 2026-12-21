/** Card art: a chain of pale hexes cutting through the computer's road. */
export function SpanCover() {
  const H = 0.866;
  const S = 15;
  const n = 5;
  const you = new Set([2, 6, 11, 15, 20]);
  const ai = new Set([5, 7, 8, 13, 14]);
  const gold = new Set([12]);
  const cells = Array.from({ length: n * n }, (_, i) => i);
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <g transform="translate(36 -4) rotate(0)">
        {cells.map((i) => {
          const r = Math.floor(i / n);
          const c = i % n;
          // Wide layout for the card: rows lean right.
          const x = S * (c + r * 0.5) + 6;
          const y = S * H * r + 18;
          const k = S * 0.58;
          const d = `M${x} ${y - k} L${x + k * H} ${y - k / 2} L${x + k * H} ${y + k / 2} L${x} ${y + k} L${x - k * H} ${y + k / 2} L${x - k * H} ${y - k / 2} Z`;
          const fill = you.has(i) ? "#f2efe6" : ai.has(i) ? "#39405a" : gold.has(i) ? "#d9b45a" : "#1d2029";
          return <path key={i} d={d} fill={fill} stroke={ai.has(i) ? "#9aa7c7" : "#2b303c"} strokeWidth="0.9" />;
        })}
      </g>
    </svg>
  );
}
