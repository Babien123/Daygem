/** Card art: a 3×3 field of holes, a gem and a bomb up. */
export function WhackCover() {
  const cells = Array.from({ length: 9 }, (_, i) => ({ x: 34 + (i % 3) * 32, y: 14 + Math.floor(i / 3) * 26 }));
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {cells.map((c, i) => (
        <g key={i}>
          <rect x={c.x} y={c.y} width="28" height="22" rx="5" fill={i === 1 ? "#10251d" : i === 5 ? "#2a1414" : "#18181d"} stroke={i === 1 ? "#2fd998" : i === 5 ? "#ff4b3a" : "#2a2a31"} strokeWidth="1" />
          <ellipse cx={c.x + 14} cy={c.y + 17} rx="10" ry="3.2" fill="#000" />
        </g>
      ))}
      <g transform="translate(70 12)">
        <polygon points="4,8 7,4 13,4 16,8 10,17" fill="#2fd998" />
        <polygon points="7,4 10,8 13,4" fill="#a8f8d6" />
        <polygon points="4,8 10,8 10,17" fill="#0f9d68" />
      </g>
      <circle cx="112" cy="49" r="6.5" fill="#141418" stroke="#ff4b3a" strokeWidth="1.5" />
      <circle cx="117" cy="41" r="2" fill="#ffd34d" />
    </svg>
  );
}
