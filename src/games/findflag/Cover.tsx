/** Card art: a name bar over four small flags, one picked right. */
export function FindFlagCover() {
  const flags = [
    // [x, y, stripes as fills top to bottom or left to right, vertical?]
    { x: 30, y: 38, f: ["#d52b1e", "#ffffff"], v: false },
    { x: 84, y: 38, f: ["#ce1126", "#ffffff"], v: false, ok: true },
    { x: 30, y: 68, f: ["#002b7f", "#fcd116", "#ce1126"], v: true },
    { x: 84, y: 68, f: ["#000000", "#dd0000", "#ffce00"], v: false },
  ];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect x="40" y="10" width="80" height="16" rx="4" fill="#1f1f26" stroke="#3a3a44" />
      <rect x="56" y="16.5" width="48" height="3" rx="1.5" fill="#e6e4ee" />
      {flags.map((g, i) => (
        <g key={i}>
          {g.f.map((fill, k) =>
            g.v ? (
              <rect key={k} x={g.x + (k * 46) / g.f.length} y={g.y} width={46 / g.f.length} height="24" fill={fill} />
            ) : (
              <rect key={k} x={g.x} y={g.y + (k * 24) / g.f.length} width="46" height={24 / g.f.length} fill={fill} />
            ),
          )}
          <rect x={g.x - 2} y={g.y - 2} width="50" height="28" rx="3" fill="none" stroke={g.ok ? "#5bd99a" : "#3a3a44"} strokeWidth={g.ok ? 2 : 1} />
        </g>
      ))}
    </svg>
  );
}
