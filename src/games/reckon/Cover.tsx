/** Card art: a target and four number chips. */
export function ReckonCover() {
  const nums = [7, 3, 25, 4];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <text x="80" y="34" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="22" fill="#f0c866">
        96
      </text>
      {nums.map((n, i) => (
        <g key={i}>
          <circle cx={35 + i * 30} cy="68" r="12" fill={i === 2 ? "#3a321c" : "#26262e"} stroke={i === 2 ? "#f0c866" : "#44444e"} />
          <text x={35 + i * 30} y="72" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="11" fill="#f2f0ea">
            {n}
          </text>
        </g>
      ))}
    </svg>
  );
}
