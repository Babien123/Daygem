const DOTS = [
  [22, 24, 1], [38, 18, 0], [54, 30, 1], [70, 20, 0], [86, 28, 1], [102, 18, 0], [118, 26, 1], [136, 20, 1],
  [28, 44, 0], [46, 50, 1], [62, 44, 1], [80, 52, 0], [96, 44, 1], [112, 50, 0], [130, 44, 1],
  [20, 68, 1], [36, 76, 0], [54, 70, 1], [72, 78, 1], [88, 70, 0], [106, 78, 1], [124, 70, 0], [140, 74, 1],
] as const;

/** Card art: a scatter of violet and gold dots. */
export function BlendCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {DOTS.map(([x, y, v], k) => (
        <circle key={k} cx={x} cy={y} r={5} fill={v ? "#a98bff" : "#e8b04f"} />
      ))}
      <rect x="54" y="84" width="52" height="14" rx="7" fill="#0c0c0f" stroke="rgba(255,255,255,0.18)" />
      <text x="80" y="94.5" textAnchor="middle" fontFamily="ui-monospace, monospace" fontWeight="700" fontSize="10" fill="#f2f0ea">? %</text>
    </svg>
  );
}
