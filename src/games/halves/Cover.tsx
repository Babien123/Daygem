/** Card art: two halves snapping into SUNFLOWER, with spare pieces beside them. */
export function HalvesCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect x="20" y="16" width="120" height="20" rx="5" fill="#1d3a28" stroke="#4fbf8b" />
      <text x="80" y="30.5" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="11" letterSpacing="0.6" fill="#e9fff2">
        SUN|FLOWER
      </text>
      {[
        ["RAIN", 48],
        ["BUTTER", 70],
      ].map(([w, y]) => (
        <g key={w}>
          <rect x="18" y={Number(y)} width="52" height="16" rx="4" fill="#2c3323" stroke="#a8cf6e" strokeOpacity="0.45" />
          <circle cx="71" cy={Number(y) + 8} r="5" fill="#2c3323" />
          <text x="44" y={Number(y) + 11.5} textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="8.5" fill="#f2f0ea">
            {w}
          </text>
        </g>
      ))}
      {[
        ["FLY", 48],
        ["BOW", 70],
      ].map(([w, y]) => (
        <g key={w}>
          <rect x="90" y={Number(y)} width="52" height="16" rx="4" fill="#2c3323" stroke="#a8cf6e" strokeOpacity="0.45" />
          <circle cx="90" cy={Number(y) + 8} r="5" fill="#0f100d" />
          <text x="118" y={Number(y) + 11.5} textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="8.5" fill="#f2f0ea">
            {w}
          </text>
        </g>
      ))}
    </svg>
  );
}
