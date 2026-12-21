/** Card art: a dotted arc from a tower that fades out mid-air, a flag on the ground and a gold landing spot. */
export function LobCover() {
  const dots = [];
  for (let k = 1; k < 12; k++) {
    const t = k / 22;
    const x = 26 + t * 230;
    const y = 58 - 150 * t + 210 * t * t;
    dots.push(<circle key={k} cx={x} cy={y} r={2.2} fill="#ffd77a" opacity={0.85 - k * 0.04} />);
  }
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect x="0" y="80" width="160" height="20" fill="#221e1a" />
      <line x1="0" y1="80" x2="160" y2="80" stroke="var(--cat-estimation)" strokeWidth="1.5" opacity="0.6" />
      <rect x="18" y="62" width="16" height="18" rx="2" fill="#2e2a35" stroke="rgba(255,255,255,0.25)" />
      {dots}
      <circle cx="94" cy="23" r="7" fill="none" stroke="rgba(255,227,154,0.6)" strokeWidth="1.2" strokeDasharray="2 2" />
      <line x1="122" y1="62" x2="122" y2="80" stroke="#ffffff" strokeWidth="1.6" />
      <path d="M122 62 L133 66 L122 70Z" fill="#ffffff" />
      <ellipse cx="136" cy="81" rx="9" ry="2.6" fill="#ffd77a" opacity="0.7" />
    </svg>
  );
}
