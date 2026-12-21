/** Card art: a dartboard with three darts in it and the checkout beside it. */
export function CheckoutCover() {
  const rad = (d: number) => ((d - 90) * Math.PI) / 180;
  const p = (r: number, d: number) => `${(56 + r * Math.cos(rad(d))).toFixed(1)} ${(50 + r * Math.sin(rad(d))).toFixed(1)}`;
  const sec = (r0: number, r1: number, a0: number, a1: number) => `M ${p(r0, a0)} L ${p(r1, a0)} A ${r1} ${r1} 0 0 1 ${p(r1, a1)} L ${p(r0, a1)} A ${r0} ${r0} 0 0 0 ${p(r0, a0)} Z`;
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <circle cx="56" cy="50" r="42" fill="#0d0d10" stroke="#2a2a30" />
      {Array.from({ length: 20 }, (_, i) => {
        const a0 = i * 18 - 9;
        const a1 = i * 18 + 9;
        const even = i % 2 === 0;
        return (
          <g key={i}>
            <path d={sec(7, 38, a0, a1)} fill={even ? "#1c1c22" : "#2b2a31"} stroke="#0b0b0d" strokeWidth="0.5" />
            <path d={sec(19, 26, a0, a1)} fill={even ? "#b98a34" : "#6a59c4"} stroke="#0b0b0d" strokeWidth="0.5" />
            <path d={sec(30, 38, a0, a1)} fill={even ? "#b98a34" : "#6a59c4"} stroke="#0b0b0d" strokeWidth="0.5" />
          </g>
        );
      })}
      <circle cx="56" cy="50" r="7" fill="#6a59c4" stroke="#0b0b0d" strokeWidth="0.5" />
      <circle cx="56" cy="50" r="3.2" fill="#f0c866" />
      {[
        [60, 27],
        [44, 34],
        [57, 51],
      ].map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="3.4" fill="#0b0b0d" opacity="0.6" />
          <circle cx={x} cy={y} r="2.4" fill="#fff6d8" />
        </g>
      ))}
      <text x="128" y="40" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="22" fill="#f0c866">87</text>
      <text x="128" y="58" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="700" fontSize="9" fill="#a3a3ad">T17 · D18</text>
      <rect x="108" y="66" width="40" height="14" rx="7" fill="none" stroke="#4fbf8b" />
      <text x="128" y="76" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="8" fill="#4fbf8b">GAME SHOT</text>
    </svg>
  );
}
