/** Card art: a winding road, two towers and a column of foes. */
export function SiegeCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <path d="M0 30 H50 V72 H100 V30 H160" fill="none" stroke="#3d3a31" strokeWidth="14" strokeLinejoin="round" />
      <path d="M0 30 H50 V72 H100 V30 H160" fill="none" stroke="rgba(255,240,200,0.14)" strokeWidth="1" strokeDasharray="3 4" />
      <circle cx="75" cy="50" r="22" fill="rgba(240,215,122,0.06)" stroke="#f0d77a" strokeOpacity="0.4" strokeDasharray="3 3" />
      <circle cx="75" cy="50" r="8" fill="#23262e" stroke="#f0d77a" strokeWidth="1.5" />
      <path d="M71 54 L79 46 M79 46 h-4 M79 46 v4" stroke="#f0d77a" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="125" cy="52" r="8" fill="#23262e" stroke="#9fd8f2" strokeWidth="1.5" />
      <path d="M125 47 V57 M120.7 49.5 L129.3 54.5 M120.7 54.5 L129.3 49.5" stroke="#9fd8f2" strokeWidth="1.4" strokeLinecap="round" />
      <line x1="75" y1="50" x2="50" y2="60" stroke="#f0d77a" strokeWidth="1" />
      {[[50, 60, 5, "#d0c4f5"], [50, 45, 4, "#d0c4f5"], [30, 30, 6.5, "#e5675f"], [12, 30, 3.5, "#f2a0b4"]].map(([x, y, r, c], i) => (
        <circle key={i} cx={x as number} cy={y as number} r={r as number} fill={c as string} />
      ))}
    </svg>
  );
}
