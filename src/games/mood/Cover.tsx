/** Card art: a sun and a moon either side of a three-note chord. */
export function MoodCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <circle cx="38" cy="50" r="13" fill="#f0c866" />
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return <line key={i} x1={38 + Math.cos(a) * 18} y1={50 + Math.sin(a) * 18} x2={38 + Math.cos(a) * 23} y2={50 + Math.sin(a) * 23} stroke="#f0c866" strokeWidth="2.4" strokeLinecap="round" />;
      })}
      <path d="M130 36 a15 15 0 1 0 0 28 a12 12 0 1 1 0 -28z" fill="#b9a7f5" />
      {[0, 1, 2].map((i) => (
        <ellipse key={i} cx={78 + i * 2} cy={64 - i * 12} rx="6" ry="4.5" fill="#ec6fd6" transform={`rotate(-20 ${78 + i * 2} ${64 - i * 12})`} />
      ))}
      <line x1="87" y1="40" x2="87" y2="64" stroke="#ec6fd6" strokeWidth="2" />
    </svg>
  );
}
