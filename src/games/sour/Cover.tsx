/** Card art: a piano roll of soft lilac notes, one of them knocked out of line in red. */
export function SourCover() {
  const notes = [
    { x: 20, y: 62, w: 16 },
    { x: 40, y: 54, w: 16 },
    { x: 60, y: 46, w: 26 },
    { x: 90, y: 54, w: 16 },
    { x: 110, y: 62, w: 16 },
    { x: 130, y: 70, w: 16 },
  ];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {[22, 34, 46, 58, 70, 82].map((y) => (
        <line key={y} x1="12" x2="148" y1={y} y2={y} stroke="rgba(255,255,255,0.07)" />
      ))}
      {notes.map((n, i) =>
        i === 3 ? (
          <g key={i}>
            <rect x={n.x} y={n.y - 4} width={n.w} height="8" rx="4" fill="none" stroke="#c9a0f2" strokeOpacity="0.5" strokeDasharray="2 2" />
            <rect x={n.x + 2} y={n.y - 13} width={n.w} height="8" rx="4" fill="#f05a5a" />
            <path d={`M${n.x + 10} ${n.y - 22}l3 -5 3 5`} fill="none" stroke="#f05a5a" strokeWidth="1.6" strokeLinecap="round" />
          </g>
        ) : (
          <rect key={i} x={n.x} y={n.y - 4} width={n.w} height="8" rx="4" fill="#c9a0f2" />
        ),
      )}
    </svg>
  );
}
