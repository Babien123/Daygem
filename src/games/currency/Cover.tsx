/** Card art: a gold banknote with four currency chips. */
export function CurrencyCover() {
  const chips = ["Krone", "Euro", "Krona", "Forint"];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <defs>
        <linearGradient id="cur-note" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2a2618" />
          <stop offset="1" stopColor="#17150f" />
        </linearGradient>
      </defs>
      <rect x="22" y="8" width="116" height="48" rx="6" fill="url(#cur-note)" stroke="#c7b66a" strokeWidth="1.2" />
      <rect x="26" y="12" width="108" height="40" rx="4" fill="none" stroke="#c7b66a" strokeOpacity="0.35" strokeDasharray="2 2" />
      {[0, 1, 2, 3, 4].map((i) => (
        <circle key={i} cx="112" cy="32" r={4 + i * 3.2} fill="none" stroke="#c7b66a" strokeOpacity={0.4 - i * 0.06} />
      ))}
      <text x="34" y="30" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="13" fill="#f4ecc8">Denmark</text>
      <text x="34" y="44" fontFamily="ui-monospace, monospace" fontSize="7" letterSpacing="1" fill="#c7b66a">? ? ?</text>
      {chips.map((c, i) => {
        const x = 8 + i * 37;
        const on = c === "Krone";
        return (
          <g key={c}>
            <rect x={x} y="66" width="33" height="22" rx="5" fill={on ? "#1d2a22" : "#22222a"} stroke={on ? "#4fbf8b" : "rgba(255,255,255,0.14)"} />
            <text x={x + 16.5} y="80.5" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="700" fontSize="7.5" fill={on ? "#e9f7ef" : "#c9c7d1"}>{c}</text>
          </g>
        );
      })}
    </svg>
  );
}
