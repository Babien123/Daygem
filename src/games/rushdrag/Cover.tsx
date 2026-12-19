/** Card art: a spinning record and a tempo line that bends upward. */
export function RushDragCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <circle cx="50" cy="50" r="30" fill="#17171c" stroke="#2a2a32" />
      {[24, 18, 12].map((r) => (
        <circle key={r} cx="50" cy="50" r={r} fill="none" stroke="#24242b" />
      ))}
      <circle cx="50" cy="50" r="8" fill="#ec6fd6" />
      <circle cx="50" cy="50" r="2" fill="#1b0c18" />
      <path d="M92 64 H108 C120 64 126 52 144 30" fill="none" stroke="#ff8a5c" strokeWidth="3" strokeLinecap="round" />
      {[92, 102, 111, 119, 126, 132, 137].map((x) => (
        <line key={x} x1={x} x2={x} y1="78" y2="84" stroke="#a3a3ad" strokeWidth="1.6" strokeLinecap="round" />
      ))}
    </svg>
  );
}
