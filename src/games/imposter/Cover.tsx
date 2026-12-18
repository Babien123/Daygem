/** Card art: four cards, one stamped as the imposter. */
export function ImposterCover() {
  const words = ["Dolphin", "Shark", "Whale", "Seal"];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {words.map((w, i) => {
        const x = 22 + (i % 2) * 60;
        const y = 12 + Math.floor(i / 2) * 40;
        const imp = w === "Shark";
        return (
          <g key={w}>
            <rect x={x} y={y} width="56" height="34" rx="7" fill={imp ? "#1d2a22" : "#22222a"} stroke={imp ? "#4fbf8b" : "rgba(255,255,255,0.12)"} strokeWidth={imp ? 1.6 : 1} />
            <text x={x + 28} y={y + 21.5} textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="700" fontSize="11" fill={imp ? "#e9f7ef" : "#c9c7d1"}>{w}</text>
          </g>
        );
      })}
      <g transform="rotate(10 128 18)">
        <rect x="108" y="10" width="42" height="13" rx="6.5" fill="#141317" stroke="#c7b66a" />
        <text x="129" y="19.4" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="7" letterSpacing="0.6" fill="#c7b66a">IMPOSTER</text>
      </g>
    </svg>
  );
}
