/** Card art: three spellings, the right one ticked. */
export function SpellboundCover() {
  const rows = [
    { t: "recieve", ok: false },
    { t: "receive", ok: true },
    { t: "receeve", ok: false },
  ];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {rows.map((r, i) => (
        <g key={r.t}>
          <rect x="30" y={14 + i * 26} width="100" height="20" rx="5" fill={r.ok ? "rgba(91,217,154,0.18)" : "#1f1f26"} stroke={r.ok ? "#5bd99a" : "#3a3a44"} />
          <text x="80" y={28 + i * 26} textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="700" fontSize="11" fill={r.ok ? "#f2f0ea" : "#a8a6b4"}>{r.t}</text>
          {r.ok && <text x="120" y={28 + i * 26} textAnchor="middle" fontSize="10" fontWeight="800" fill="#5bd99a">✓</text>}
        </g>
      ))}
    </svg>
  );
}
