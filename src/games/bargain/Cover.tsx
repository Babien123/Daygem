/** Card art: a swinging price tag, 25% off, with the new price. */
export function BargainCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <path d="M80 6 L70 30" stroke="#6a6775" strokeWidth="1.5" />
      <g transform="rotate(-8 80 56)">
        <path d="M48 30 H112 a6 6 0 0 1 6 6 V82 a6 6 0 0 1 -6 6 H48 a6 6 0 0 1 -6 -6 V36 a6 6 0 0 1 6 -6Z" fill="#1d1c22" stroke="#f0c866" strokeWidth="1.6" />
        <circle cx="80" cy="38" r="3.5" fill="#0b0b0e" stroke="#6a6775" />
        <rect x="58" y="46" width="44" height="14" rx="7" fill="#f0c866" />
        <text x="80" y="57" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="10" fill="#1d1606">25% OFF</text>
        <text x="62" y="78" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="700" fontSize="10" fill="#8c8995">$80</text>
        <line x1="52" y1="75" x2="72" y2="75" stroke="#e5675f" strokeWidth="1.5" />
        <text x="96" y="80" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="16" fill="#f2f0ea">$60</text>
      </g>
    </svg>
  );
}
