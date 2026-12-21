/** Card art: a dark box, two mirrors and a laser bouncing from its emitter to its target. */
export function MirrorsCover() {
  const X0 = 40;
  const Y0 = 12;
  const S = 19;
  const cx = (c: number) => X0 + c * S + S / 2;
  const cy = (r: number) => Y0 + r * S + S / 2;
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect width="160" height="100" fill="#0c0b10" />
      <rect x={X0} y={Y0} width={S * 4} height={S * 4} rx="4" fill="#16151c" stroke="#2c2a35" />
      {[1, 2, 3].map((i) => (
        <g key={i} stroke="#211f29" strokeWidth="1">
          <line x1={X0 + i * S} y1={Y0} x2={X0 + i * S} y2={Y0 + 4 * S} />
          <line x1={X0} y1={Y0 + i * S} x2={X0 + 4 * S} y2={Y0 + i * S} />
        </g>
      ))}
      <polyline points={`${X0 - 12},${cy(1)} ${cx(1)},${cy(1)} ${cx(1)},${cy(3)} ${cx(3)},${cy(3)} ${cx(3)},${Y0 - 8}`} fill="none" stroke="#ff7a9c" strokeWidth="5" opacity="0.25" strokeLinejoin="round" />
      <polyline points={`${X0 - 12},${cy(1)} ${cx(1)},${cy(1)} ${cx(1)},${cy(3)} ${cx(3)},${cy(3)} ${cx(3)},${Y0 - 8}`} fill="none" stroke="#ffb3c6" strokeWidth="1.8" strokeLinejoin="round" />
      {[
        [1, 1, "\\"],
        [3, 1, "\\"],
        [3, 3, "/"],
      ].map(([r, c, m]) => {
        const x = cx(c as number);
        const y = cy(r as number);
        const d = S * 0.34;
        return <line key={`${r}${c}`} x1={x - d} y1={m === "/" ? y + d : y - d} x2={x + d} y2={m === "/" ? y - d : y + d} stroke="#e8e6f2" strokeWidth="2.6" strokeLinecap="round" />;
      })}
      <circle cx={X0 - 12} cy={cy(1)} r="5" fill="#ff7a9c" />
      <circle cx={cx(3)} cy={Y0 - 8} r="5" fill="none" stroke="#ff7a9c" strokeWidth="2" />
      <circle cx={cx(3)} cy={Y0 - 8} r="2" fill="#ffb3c6" />
    </svg>
  );
}
