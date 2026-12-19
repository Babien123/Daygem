/** Card art: a corner of a 6×6 sudoku with a few digits filled in. */
export function SixesCover() {
  const cells = [3, 0, 5, 0, 1, 0, 0, 1, 0, 6, 0, 2, 2, 0, 0, 0, 5, 0, 0, 5, 1, 0, 0, 3];
  const mine = new Set([5, 8, 20]);
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {cells.map((v, i) => {
        const r = Math.floor(i / 6);
        const c = i % 6;
        const x = 32 + c * 16 + (c >= 3 ? 4 : 0);
        const y = 14 + r * 16 + (r >= 2 ? 4 : 0);
        const sel = i === 15;
        return (
          <g key={i}>
            <rect x={x} y={y} width="14" height="14" rx="3" fill={sel ? "#2a5446" : "#1c1d22"} stroke={sel ? "#7fc4a6" : "none"} strokeWidth="1.2" />
            {v !== 0 && (
              <text x={x + 7} y={y + 10.5} textAnchor="middle" fontSize="10" fontWeight="700" fill={mine.has(i) ? "#7fc4a6" : "#f4f4f6"} fontFamily="system-ui, sans-serif">
                {v}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
