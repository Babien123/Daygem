/** Card art: a lantern pushing a little flock of wisps toward a glowing ring. */
export function HerdCover() {
  const wisps: [number, number, string][] = [
    [84, 50, "#a497ff"],
    [94, 42, "#5fd0b0"],
    [92, 58, "#f08fb8"],
    [102, 52, "#72b0f5"],
  ];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect width="160" height="100" fill="#0c131c" />
      <circle cx="46" cy="52" r="30" fill="#f3cf6a" opacity="0.1" />
      <circle cx="132" cy="50" r="16" fill="#5fd0b0" opacity="0.12" />
      <circle cx="132" cy="50" r="16" fill="none" stroke="#5fd0b0" strokeWidth="2" strokeDasharray="7 3.5" />
      <circle cx="132" cy="50" r="3.4" fill="#f4f1ff" />
      <path d="M70 80 l8 -6 l9 2 l3 8 l-9 5 l-10 -2z" fill="#2c2546" stroke="#5a4f8c" strokeWidth="1" />
      {wisps.map(([x, y, c]) => (
        <g key={x + y}>
          <circle cx={x} cy={y} r="7.5" fill={c} opacity="0.3" />
          <circle cx={x} cy={y} r="4" fill="#f4f1ff" />
          <circle cx={x + 0.4} cy={y - 0.6} r="0.8" fill="#1a1530" />
          <circle cx={x + 2.6} cy={y - 0.6} r="0.8" fill="#1a1530" />
        </g>
      ))}
      <circle cx="46" cy="52" r="7" fill="#f3cf6a" />
      <circle cx="46" cy="52" r="9.5" fill="none" stroke="#fff6dc" strokeWidth="1.2" opacity="0.8" />
      <circle cx="46" cy="52" r="2.6" fill="#fff6dc" />
    </svg>
  );
}
