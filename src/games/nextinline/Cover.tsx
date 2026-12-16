/** Card art: a row of numbers ending in a glowing question mark. */
export function NextInLineCover() {
  const nums = ["2", "6", "12", "20"];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {nums.map((n, i) => (
        <g key={n}>
          <rect x={20 + i * 25} y="38" width="21" height="24" rx="4" fill="#202028" stroke="rgba(255,255,255,0.1)" />
          <text x={30.5 + i * 25} y="54" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="700" fontSize="10" fill="#f2f0ea">{n}</text>
        </g>
      ))}
      <rect x="120" y="38" width="21" height="24" rx="4" fill="rgba(127,196,166,0.15)" stroke="#7fc4a6" strokeDasharray="3 2" />
      <text x="130.5" y="55" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="700" fontSize="12" fill="#7fc4a6">?</text>
    </svg>
  );
}
