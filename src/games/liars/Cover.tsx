/** Card art: three figures, speech bubbles, one masked liar. */
export function LiarsCover() {
  const people = [
    { x: 40, c: "#7fc4a6", liar: false },
    { x: 80, c: "#e5675f", liar: true },
    { x: 120, c: "#7fc4a6", liar: false },
  ];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect width="160" height="100" fill="#0e0d12" />
      {people.map((p, i) => (
        <g key={i}>
          <rect x={p.x - 16} y={10 + (i % 2) * 6} width="32" height="18" rx="6" fill="#23212b" stroke="#3a3746" />
          <path d={`M${p.x - 3} ${28 + (i % 2) * 6} L${p.x} ${34 + (i % 2) * 6} L${p.x + 4} ${28 + (i % 2) * 6} Z`} fill="#23212b" />
          {[0, 1].map((l) => (
            <rect key={l} x={p.x - 10} y={15 + (i % 2) * 6 + l * 6} width={l ? 13 : 20} height="2.6" rx="1.3" fill={p.liar ? "#e5675f" : "#a3a3ad"} opacity={p.liar ? 0.8 : 0.7} />
          ))}
          <circle cx={p.x} cy="58" r="10" fill="#2c2a35" stroke={p.c} strokeWidth="2" />
          <path d={`M${p.x - 18} 92 Q${p.x - 16} 72 ${p.x} 72 Q${p.x + 16} 72 ${p.x + 18} 92 Z`} fill="#2c2a35" stroke={p.c} strokeWidth="2" />
          {p.liar && <rect x={p.x - 9} y="54" width="18" height="5" rx="2.5" fill="#e5675f" />}
        </g>
      ))}
    </svg>
  );
}
