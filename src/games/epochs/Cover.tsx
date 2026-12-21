/** Card art: a 3 × 3 grid of fields by centuries, a few squares filled. */
export function EpochsCover() {
  const cols = ["1600s", "1700s", "1800s"];
  const filled: Record<string, string> = { "0-1": "Mozart", "1-2": "Darwin", "2-0": "Milton" };
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {cols.map((c, i) => (
        <g key={c}>
          <rect x={46 + i * 38} y="8" width="34" height="14" rx="4" fill="#1d1b14" stroke="rgba(199,182,106,0.4)" />
          <text x={63 + i * 38} y="18" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="7.5" fill="#c7b66a">{c}</text>
        </g>
      ))}
      {["Composer", "Scientist", "Writer"].map((r, row) => (
        <g key={row}>
          <rect x="8" y={26 + row * 23} width="34" height="20" rx="4" fill="#18181d" stroke="rgba(255,255,255,0.1)" />
          <text x="25" y={38.5 + row * 23} textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="700" fontSize="5.6" fill="#d8d6de">{r}</text>
          {cols.map((_, col) => {
            const name = filled[`${row}-${col}`];
            return (
              <g key={col}>
                <rect x={46 + col * 38} y={26 + row * 23} width="34" height="20" rx="4" fill={name ? "#1c2b24" : "rgba(255,255,255,0.02)"} stroke={name ? "#4fbf8b" : "rgba(255,255,255,0.16)"} strokeDasharray={name ? undefined : "2 2"} />
                {name && <text x={63 + col * 38} y={38.5 + row * 23} textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="700" fontSize="6.5" fill="#e9f7ef">{name}</text>}
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}
