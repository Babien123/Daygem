/** Card art: an odometer reading 091, with "multiples of 7" ticks before it. */
export function OdometerCover() {
  const digits = ["0", "9", "1"];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect x="32" y="22" width="96" height="50" rx="10" fill="#050506" stroke="#2a2a30" />
      {digits.map((d, i) => (
        <g key={i}>
          <rect x={39 + i * 28} y="28" width="24" height="38" rx="5" fill="#26262e" />
          <rect x={39 + i * 28} y="28" width="24" height="9" rx="5" fill="#0d0d10" opacity="0.7" />
          <rect x={39 + i * 28} y="57" width="24" height="9" rx="5" fill="#0d0d10" opacity="0.7" />
          <text x={51 + i * 28} y="56" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="26" fill={i === 0 ? "#4a4a52" : "#b8f0d2"}>{d}</text>
        </g>
      ))}
      <rect x="30" y="20" width="100" height="54" rx="12" fill="none" stroke="#4fbf8b" strokeWidth="1.5" opacity="0.7" />
      {["84", "85", "86", "87", "88", "89", "90"].map((v, i) => (
        <text key={v} x={23 + i * 19} y="90" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="700" fontSize="8" fill={v === "84" ? "#4fbf8b" : "#5d5d66"}>{v}</text>
      ))}
      <text x="80" y="13" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="700" fontSize="8" fill="#f0c866" letterSpacing="1">MULTIPLES OF 7</text>
    </svg>
  );
}
