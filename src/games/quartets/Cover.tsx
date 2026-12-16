/** Card art: a solved coloured row above a grid of word tiles. */
export function QuartetsCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect x="34" y="16" width="92" height="14" rx="3" fill="#e8cf6b" />
      <text x="80" y="26" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="7" fill="#121216">TREES</text>
      {Array.from({ length: 12 }, (_, i) => (
        <rect key={i} x={34 + (i % 4) * 23.5} y={34 + Math.floor(i / 4) * 17} width="21" height="14" rx="3" fill={i === 5 || i === 6 ? "#f2f0ea" : "#2a2a32"} />
      ))}
    </svg>
  );
}
