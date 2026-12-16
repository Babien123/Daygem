/** Card art: a country name and four city buttons, one right. */
export function CapitalsCover() {
  const cities = ["Sydney", "Canberra", "Perth", "Darwin"];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <text x="80" y="30" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="15" fill="#f2f0ea">
        Australia
      </text>
      {cities.map((c, i) => (
        <g key={c}>
          <rect x={i % 2 ? 82 : 26} y={i < 2 ? 44 : 68} width="52" height="18" rx="4" fill={c === "Canberra" ? "rgba(91,217,154,0.2)" : "#1f1f26"} stroke={c === "Canberra" ? "#5bd99a" : "#3a3a44"} />
          <text x={i % 2 ? 108 : 52} y={i < 2 ? 56 : 80} textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontSize="8" fontWeight="600" fill="#e6e4ee">
            {c}
          </text>
        </g>
      ))}
    </svg>
  );
}
