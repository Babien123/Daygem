/** Card art: glowing gates with gaps and a light slipping through. */
export function DriftCover() {
  const gates = [
    { y: 18, cx: 62, gap: 34 },
    { y: 44, cx: 92, gap: 30 },
    { y: 70, cx: 74, gap: 26 },
  ];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {gates.map((g, i) => (
        <g key={i} fill={["#b48cf0", "#d98ad6", "#e08fb0"][i]} opacity={0.9}>
          <rect x="16" y={g.y} width={g.cx - g.gap / 2 - 16} height="5" rx="2.5" />
          <rect x={g.cx + g.gap / 2} y={g.y} width={144 - g.cx - g.gap / 2} height="5" rx="2.5" />
        </g>
      ))}
      <circle cx="74" cy="86" r="9" fill="rgba(255,220,150,0.25)" />
      <circle cx="74" cy="86" r="4" fill="#fff6dc" />
    </svg>
  );
}
