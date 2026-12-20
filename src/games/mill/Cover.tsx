/** Card art: the nested squares of a morris board with a glowing mill. */
export function MillCover() {
  const ring = (a: number, b: number) => [[a, a], [50, a], [b, a], [b, 50], [b, b], [50, b], [a, b], [a, 50]];
  const pts = [...ring(8, 92), ...ring(30, 70)].map(([x, y]) => [32 + x! * 0.96, 2 + y! * 0.96] as const);
  const you = [0, 1, 2, 12];
  const ai = [4, 9, 13, 15];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <defs>
        <radialGradient id="miY" cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#fffdf6" /><stop offset="1" stopColor="#bdb59f" /></radialGradient>
        <radialGradient id="miA" cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#5b6479" /><stop offset="1" stopColor="#181b23" /></radialGradient>
      </defs>
      <rect x={pts[0]![0]} y={pts[0]![1]} width={pts[4]![0] - pts[0]![0]} height={pts[4]![1] - pts[0]![1]} fill="none" stroke="#3d4455" strokeWidth="1.6" />
      <rect x={pts[8]![0]} y={pts[8]![1]} width={pts[12]![0] - pts[8]![0]} height={pts[12]![1] - pts[8]![1]} fill="none" stroke="#3d4455" strokeWidth="1.6" />
      {[1, 3, 5, 7].map((i) => <line key={i} x1={pts[i]![0]} y1={pts[i]![1]} x2={pts[i + 8]![0]} y2={pts[i + 8]![1]} stroke="#3d4455" strokeWidth="1.6" />)}
      <line x1={pts[0]![0]} y1={pts[0]![1]} x2={pts[2]![0]} y2={pts[2]![1]} stroke="#9be3b4" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
      {pts.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="2" fill="#3d4455" />
          {you.includes(i) && <circle cx={x} cy={y} r="6.5" fill="url(#miY)" />}
          {ai.includes(i) && <circle cx={x} cy={y} r="6.5" fill="url(#miA)" stroke="#9aa7c7" strokeOpacity="0.6" />}
        </g>
      ))}
    </svg>
  );
}
