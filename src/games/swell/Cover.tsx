/** Card art: a small white square beside a gold circle swelling out, with a dashed smaller guess. */
export function SwellCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect x="22" y="38" width="24" height="24" rx="1" fill="#ece6da" />
      <line x1="64" y1="16" x2="64" y2="84" stroke="rgba(255,255,255,0.12)" strokeWidth="1" strokeDasharray="3 4" />
      <circle cx="110" cy="50" r="30" fill="#d9a35b" fillOpacity="0.85" stroke="#ffd79a" strokeWidth="1.5" />
      <circle cx="110" cy="50" r="21" fill="none" stroke="#ffffff" strokeWidth="1.5" strokeDasharray="4 3" />
      <path d="M134 26 L142 18 M142 18 L135 18 M142 18 L142 25" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" fill="none" />
    </svg>
  );
}
