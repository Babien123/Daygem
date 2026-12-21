/** Card art: a numbered pie cut into three equal slices, pulled slightly apart. */
export function SlicesCover() {
  const vals = [4, 4, 2, 5, 6, 3, 8, 2, 5];
  const groups = [0, 0, 1, 1, 1, 2, 2, 2, 0];
  const fills = ["#3b3220", "#2b2547", "#1f3a33"];
  const rad = (d: number) => ((d - 90) * Math.PI) / 180;
  const P = (r: number, d: number, ox = 0, oy = 0) => `${(80 + ox + r * Math.cos(rad(d))).toFixed(1)} ${(50 + oy + r * Math.sin(rad(d))).toFixed(1)}`;
  const offs = [20, 140, 260].map((d) => [Math.cos(rad(d)) * 4, Math.sin(rad(d)) * 4]);
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {vals.map((v, i) => {
        const a0 = i * 40;
        const a1 = a0 + 40;
        const [ox, oy] = offs[groups[i]!]!;
        const tx = 80 + ox! + 27 * Math.cos(rad(a0 + 20));
        const ty = 50 + oy! + 27 * Math.sin(rad(a0 + 20));
        return (
          <g key={i}>
            <path d={`M ${P(10, a0, ox, oy)} L ${P(41, a0, ox, oy)} A 41 41 0 0 1 ${P(41, a1, ox, oy)} L ${P(10, a1, ox, oy)} A 10 10 0 0 0 ${P(10, a0, ox, oy)} Z`} fill={fills[groups[i]!]} stroke="#0b0b0d" strokeWidth="1" />
            <text x={tx} y={ty + 3.5} textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="10" fill="#f4f4f6">{v}</text>
          </g>
        );
      })}
      <circle cx="80" cy="50" r="8" fill="#111114" />
      <text x="80" y="53.5" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="10" fill="#f0c866">3</text>
      <text x="20" y="30" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="12" fill="#5bd99a">13</text>
      <text x="140" y="30" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="12" fill="#5bd99a">13</text>
      <text x="140" y="80" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="12" fill="#5bd99a">13</text>
    </svg>
  );
}
