const FIELD = [
  [14, 20, 0.8], [30, 70, 0.6], [44, 34, 1], [26, 46, 0.6], [62, 18, 0.7], [70, 82, 0.6], [86, 60, 0.8], [140, 22, 0.6],
  [148, 78, 0.9], [120, 88, 0.6], [12, 86, 0.7], [56, 60, 0.6], [80, 30, 0.6], [150, 48, 0.6],
] as const;
const SHAPE = [[100, 34], [112, 44], [108, 60], [124, 64], [130, 50]] as const;

/** Card art: a starfield with one constellation joined up in gold. */
export function StargazeCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {FIELD.map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r * 1.6} fill="#c9c3ee" />
      ))}
      <polyline points={SHAPE.map(([x, y]) => `${x},${y}`).join(" ")} fill="none" stroke="#ffd36e" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      {SHAPE.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i === 0 ? 3 : 2.2} fill="#fff4cc" />
      ))}
    </svg>
  );
}
