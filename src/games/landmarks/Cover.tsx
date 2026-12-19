/** Card art: a postcard with a tower, a stamp and two country chips. */
export function LandmarksCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <g transform="rotate(-4 80 46)">
        <rect x="26" y="10" width="108" height="66" rx="6" fill="#efe6c8" />
        <rect x="30" y="14" width="64" height="58" rx="3" fill="#1b2230" />
        <circle cx="78" cy="28" r="6" fill="#e0a54a" opacity="0.9" />
        <path d="M62 66 L62 22 M54 66 L62 22 L70 66 M57 48 L67 48 M58.8 36 L65.2 36 M50 66 L74 66" stroke="#f4ecc8" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <rect x="104" y="18" width="22" height="26" rx="2" fill="none" stroke="#c7b66a" strokeWidth="1.2" strokeDasharray="2 1.5" />
        <circle cx="115" cy="31" r="6" fill="#c7b66a" opacity="0.5" />
        {[52, 58, 64].map((y) => (
          <line key={y} x1="100" y1={y} x2="128" y2={y} stroke="#b9ae8a" strokeWidth="1" />
        ))}
      </g>
      <rect x="22" y="82" width="56" height="14" rx="5" fill="#1d2a22" stroke="#4fbf8b" />
      <text x="50" y="91.6" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="700" fontSize="7.5" fill="#e9f7ef">France</text>
      <rect x="82" y="82" width="56" height="14" rx="5" fill="#22222a" stroke="rgba(255,255,255,0.14)" />
      <text x="110" y="91.6" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="700" fontSize="7.5" fill="#c9c7d1">Belgium</text>
    </svg>
  );
}
