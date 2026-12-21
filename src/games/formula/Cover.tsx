/** Card art: two fact cards and a times sign, the answer glowing. */
export function FormulaCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {[0, 1].map((i) => {
        const x = 12 + i * 78;
        return (
          <g key={i}>
            <rect x={x} y="12" width="58" height="46" rx="8" fill="#22222a" stroke="rgba(255,255,255,0.12)" />
            <text x={x + 29} y="28" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="700" fontSize="7" fill="#d8d6de">{i === 0 ? "Legs on" : "Strings on"}</text>
            <text x={x + 29} y="37" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="700" fontSize="7" fill="#d8d6de">{i === 0 ? "a spider" : "a violin"}</text>
            <rect x={x + 17} y="42" width="24" height="11" rx="5.5" fill="#c7b66a" />
            <text x={x + 29} y="50.5" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="8" fill="#1d1606">{i === 0 ? 8 : 4}</text>
          </g>
        );
      })}
      <text x="80" y="42" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="18" fill="#c7b66a">×</text>
      <rect x="40" y="66" width="80" height="24" rx="8" fill="#16231c" stroke="#4fbf8b" />
      <text x="80" y="83" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="15" fill="#e9f7ef">= 32</text>
    </svg>
  );
}
