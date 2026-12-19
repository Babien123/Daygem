/** Card art: three lanes, a gem and a rock falling, the catcher under the gem. */
export function CatchCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect x="36" y="8" width="88" height="86" rx="8" fill="#0f0f12" stroke="#25252b" />
      <line x1="65" y1="12" x2="65" y2="90" stroke="#26262c" strokeDasharray="3 3" />
      <line x1="95" y1="12" x2="95" y2="90" stroke="#26262c" strokeDasharray="3 3" />
      <g transform="translate(43 44)">
        <polygon points="4,8 7,4 13,4 16,8 10,17" fill="#2fd998" />
        <polygon points="7,4 10,8 13,4" fill="#a8f8d6" />
        <polygon points="4,8 10,8 10,17" fill="#0f9d68" />
      </g>
      <polygon points="104,30 108,22 116,20 121,27 119,35 111,38" fill="#56505c" stroke="#ff4b3a" strokeWidth="1.5" />
      <g transform="translate(73 18)">
        <polygon points="4,8 7,4 13,4 16,8 10,17" fill="#ffcc33" />
        <polygon points="7,4 10,8 13,4" fill="#fff1a6" />
      </g>
      <rect x="38" y="76" width="24" height="6" rx="3" fill="#e07a6a" />
    </svg>
  );
}
