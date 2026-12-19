const C = ["#a497ff", "#5fd0b0", "#f08fb8", "#f3cf6a", "#72b0f5", "#ef8a6b"];
/** Card art: a wall of gem bricks breaking, ball and paddle below. */
export function RicochetCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {Array.from({ length: 24 }, (_, i) => {
        const c = i % 8;
        const r = Math.floor(i / 8);
        if ((r === 2 && (c === 3 || c === 4)) || (r === 1 && c === 4)) return null;
        return <rect key={i} x={22 + c * 15} y={12 + r * 8} width="14" height="6.5" rx="2" fill={C[(r + c) % 6]} opacity={0.9} />;
      })}
      <path d="M86 52 L95 44 M88 56 L97 58 M83 50 L82 42" stroke="#f3cf6a" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="84" cy="56" r="3" fill="#f4f1ff" />
      <path d="M84 56 L66 80" stroke="#f4f1ff" strokeOpacity="0.25" strokeWidth="2" strokeDasharray="2 3" />
      <rect x="52" y="84" width="30" height="4" rx="2" fill="#a497ff" />
    </svg>
  );
}
