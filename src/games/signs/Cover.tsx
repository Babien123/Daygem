/** Card art: 6 ? 3 ? 2 = 20 with the signs being filled in. */
export function SignsCover() {
  const box = (x: number, v: string, on: boolean) => (
    <g>
      <rect x={x} y="36" width="22" height="26" rx="5" fill={on ? "rgba(240,200,102,0.14)" : "none"} stroke={on ? "#f0c866" : "#6a6775"} strokeWidth="1.6" strokeDasharray={on ? undefined : "3 3"} />
      <text x={x + 11} y="55" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="16" fill={on ? "#f0c866" : "#8c8995"}>{v}</text>
    </g>
  );
  const n = (x: number, v: string) => (
    <text x={x} y="56" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="19" fill="#f2f0ea">{v}</text>
  );
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {n(20, "6")}
      {box(32, "×", true)}
      {n(66, "3")}
      {box(78, "?", false)}
      {n(112, "2")}
      <text x="140" y="56" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="15" fill="#f0c866">=20</text>
      <text x="80" y="86" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="700" fontSize="11" fill="#8c8995">+  −  ×  ÷</text>
    </svg>
  );
}
