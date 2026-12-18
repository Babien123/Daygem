const DARTS = [
  [30, 30], [52, 22], [70, 40], [96, 28], [120, 36], [40, 60], [64, 70], [90, 62], [116, 74], [136, 56], [24, 82],
] as const;

/** Card art: a shoal heading right, one dart heading the other way. */
export function StrayCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {DARTS.map(([x, y], i) => (
        <path key={i} d="M5 0 L-3.6 -3.6 L-1.6 0 L-3.6 3.6 Z" transform={`translate(${x} ${y}) rotate(${i === 7 ? 180 : -8 + (i % 3) * 6}) scale(1.5)`} fill={i === 7 ? "#ffe08a" : "#d9d2ff"} />
      ))}
      <circle cx="90" cy="62" r="11" fill="none" stroke="#ffe08a" strokeWidth="1.5" />
    </svg>
  );
}
