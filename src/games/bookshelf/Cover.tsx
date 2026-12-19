/** Card art: a title card above two shelves of book spines. */
export function BookshelfCover() {
  const left = [["#8f3b3b", 26], ["#2f5d7c", 22], ["#3f6b48", 28]] as const;
  const right = [["#7a5a2e", 24], ["#5b4a86", 28]] as const;
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect x="40" y="6" width="80" height="30" rx="5" fill="#26231b" stroke="#c7b66a" strokeOpacity="0.6" />
      <rect x="40" y="6" width="6" height="30" rx="2" fill="#000" opacity="0.35" />
      <text x="83" y="25" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="10" fill="#f6efd2">Emma</text>
      {[0, 1].map((k) => (
        <g key={k}>
          <rect x={12 + k * 72} y="44" width="64" height="50" rx="6" fill="#1d1d23" stroke="rgba(255,255,255,0.14)" />
          <text x={44 + k * 72} y="56" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="700" fontSize="7" fill="#c9c7d1">{k ? "Dickens" : "Austen"}</text>
          <rect x={12 + k * 72} y="86" width="64" height="5" fill="#7a5a34" />
        </g>
      ))}
      {left.map(([c, h], i) => (
        <rect key={i} x={30 + i * 9} y={86 - h} width="7" height={h} rx="1" fill={c} />
      ))}
      {right.map(([c, h], i) => (
        <rect key={i} x={107 + i * 9} y={86 - h} width="7" height={h} rx="1" fill={c} />
      ))}
      <path d="M58 38 Q50 50 42 62" stroke="#c7b66a" strokeWidth="1.4" fill="none" strokeDasharray="3 3" />
    </svg>
  );
}
