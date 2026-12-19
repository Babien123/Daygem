/** Card art: a gem on a small grid with a dashed route back to its home and a rewind arrow. */
export function RewindCover() {
  const c = (r: number, k: number) => ({ x: 46 + k * 17, y: 8 + r * 17 });
  const route = [[4, 0], [3, 0], [3, 1], [2, 1], [2, 2], [1, 2], [1, 3]] as const;
  const pts = route.map(([r, k]) => `${c(r, k).x + 8},${c(r, k).y + 8}`).join(" ");
  const g = c(1, 3);
  const h = c(4, 0);
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {Array.from({ length: 25 }, (_, i) => {
        const p = c(Math.floor(i / 5), i % 5);
        return <rect key={i} x={p.x} y={p.y} width="15" height="15" rx="3" fill="#141418" stroke="#24242b" strokeWidth="0.6" />;
      })}
      <polyline points={pts} fill="none" stroke="#c98bd9" strokeWidth="1.6" strokeDasharray="2.5 2.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.8" />
      <circle cx={h.x + 7.5} cy={h.y + 7.5} r="5.5" fill="none" stroke="#c98bd9" strokeWidth="1.2" strokeDasharray="2 1.6" />
      <g transform={`translate(${g.x + 0.5} ${g.y}) scale(0.38)`}>
        <path d="M20 4 L34 15 L20 36 L6 15 Z" fill="#e3b5f0" stroke="#fff" strokeOpacity="0.8" strokeWidth="1.5" strokeLinejoin="round" />
      </g>
      <path d="M28 44 L18 50 L28 56 Z M38 44 L28 50 L38 56 Z" fill="#c98bd9" opacity="0.9" />
    </svg>
  );
}
