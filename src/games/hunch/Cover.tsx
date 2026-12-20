/** Card art: a clue ladder over a board of names, one of them lit. */
export function HunchCover() {
  const names = ["Newton", "Curie", "Darwin", "Tesla"];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect x="14" y="10" width="132" height="40" rx="8" fill="#16161b" stroke="rgba(255,255,255,0.1)" />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <text x="32" y={23 + i * 11} textAnchor="end" fontFamily="ui-monospace, monospace" fontSize="6.5" fill={i < 2 ? "#c7b66a" : "#6e6c78"}>{[250, 180, 120][i]}</text>
          <rect x="38" y={18.5 + i * 11} width={i === 0 ? 92 : i === 1 ? 74 : 60} height="5" rx="2.5" fill={i < 2 ? "#cfcdd6" : "rgba(255,255,255,0.08)"} opacity={i < 2 ? 0.75 : 1} />
        </g>
      ))}
      {names.map((n, i) => {
        const x = 14 + i * 33.5;
        const hit = n === "Curie";
        return (
          <g key={n}>
            <rect x={x} y="60" width="30" height="26" rx="6" fill={hit ? "#1f3329" : "#22222a"} stroke={hit ? "#4fbf8b" : "rgba(255,255,255,0.12)"} strokeWidth={hit ? 1.5 : 1} />
            <text x={x + 15} y="76" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="700" fontSize="7" fill={hit ? "#e9f7ef" : "#c9c7d1"}>{n}</text>
          </g>
        );
      })}
    </svg>
  );
}
