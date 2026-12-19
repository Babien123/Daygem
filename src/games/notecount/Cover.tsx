/** Card art: a burst of glowing notes on a roll, and the count. */
export function NoteCountCover() {
  const balls: [number, number][] = [[30, 62], [48, 44], [62, 54], [78, 34], [78, 58], [96, 46]];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <defs>
        <radialGradient id="ncb" cx="35%" cy="30%">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.55" stopColor="#ec6fd6" />
        </radialGradient>
      </defs>
      <line x1="20" x2="112" y1="76" y2="76" stroke="rgba(255,255,255,0.1)" />
      {balls.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="6.5" fill="url(#ncb)" />
      ))}
      <text x="136" y="62" textAnchor="middle" fontSize="34" fontWeight="800" fill="#fff" fontFamily="system-ui, sans-serif">
        6
      </text>
    </svg>
  );
}
