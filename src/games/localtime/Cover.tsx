/** Card art: a day clock and a night clock side by side. */
export function LocalTimeCover() {
  const face = (cx: number, h: number, m: number, night: boolean) => {
    const ha = ((h % 12) + m / 60) * 30 * (Math.PI / 180);
    const ma = m * 6 * (Math.PI / 180);
    const ink = night ? "#f4f4f6" : "#111";
    return (
      <g>
        <circle cx={cx} cy="60" r="40" fill={night ? "#1a2233" : "#e9eef8"} stroke={night ? "#3a4560" : "#9aa1b2"} strokeWidth="2" />
        <line x1={cx} y1="60" x2={cx + Math.sin(ha) * 20} y2={60 - Math.cos(ha) * 20} stroke={ink} strokeWidth="5" strokeLinecap="round" />
        <line x1={cx} y1="60" x2={cx + Math.sin(ma) * 31} y2={60 - Math.cos(ma) * 31} stroke={ink} strokeWidth="3" strokeLinecap="round" />
        <circle cx={cx} cy="60" r="3.5" fill="#8b7cf6" />
      </g>
    );
  };
  return (
    <svg viewBox="0 0 220 120" aria-hidden style={{ width: "100%", height: "100%", background: "#0c0c0f" }}>
      {face(58, 9, 0, false)}
      <text x="110" y="66" textAnchor="middle" fill="#6b6b76" fontSize="18" fontFamily="sans-serif">→</text>
      {face(162, 17, 0, true)}
    </svg>
  );
}
