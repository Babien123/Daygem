/** Card art: a 4x4 grid with a lit pattern, one tile mid-flip. */
export function AfterimageCover() {
  const lit = new Set([1, 4, 6, 11, 13]);
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {Array.from({ length: 16 }, (_, i) => {
        const x = 52 + (i % 4) * 15;
        const y = 20 + Math.floor(i / 4) * 15;
        const on = lit.has(i);
        return <rect key={i} x={i === 13 ? x + 3 : x} y={y} width={i === 13 ? 6 : 12} height="12" rx="2.5" fill={on ? "#d9cfff" : "#202028"} stroke={on ? "none" : "rgba(255,255,255,0.08)"} opacity={on ? 1 : 0.9} />;
      })}
    </svg>
  );
}
