/** Card art: a 4x4 grid of one colour with one slightly lighter tile. */
export function TintCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {Array.from({ length: 16 }, (_, i) => (
        <rect key={i} x={52 + (i % 4) * 15} y={20 + Math.floor(i / 4) * 15} width="13" height="13" rx="3" fill={i === 9 ? "#9d8ff8" : "#7d6ce8"} />
      ))}
    </svg>
  );
}
