/** Card art: a 4×4 board with a plus shape of lights. */
export function BlackoutCover() {
  const on = new Set([1, 4, 5, 6, 9, 15]);
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {Array.from({ length: 16 }, (_, i) => (
        <rect key={i} x={46 + (i % 4) * 18} y={14 + Math.floor(i / 4) * 18} width="15" height="15" rx="4" fill={on.has(i) ? "#7fc4a6" : "#1a1a20"} stroke={on.has(i) ? "#b4ecd2" : "#2c2c34"} />
      ))}
    </svg>
  );
}
