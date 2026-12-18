/** Card art: a melody drawn as a glowing line over a staff, with a dimmer wrong option. */
export function ContourCover() {
  const right = [[30, 66], [56, 40], [82, 52], [108, 26], [134, 44]];
  const wrong = [[30, 40], [56, 66], [82, 52], [108, 72], [134, 56]];
  const d = (p: number[][]) => p.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {[30, 44, 58, 72].map((y) => (
        <line key={y} x1="18" x2="146" y1={y} y2={y} stroke="rgba(255,255,255,0.07)" />
      ))}
      <path d={d(wrong)} fill="none" stroke="#4a3a48" strokeWidth="2" strokeLinejoin="round" />
      <path d={d(right)} fill="none" stroke="#ec6fd6" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      {right.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="3.6" fill="#fff" />
      ))}
    </svg>
  );
}
