/** Card art: two pins joined by a dashed arc, with a distance. */
export function BallparkCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <path d="M48 66 Q 88 14 126 50" fill="none" stroke="#f2f0ea" strokeWidth="2" strokeDasharray="4 4" strokeLinecap="round" />
      <circle cx="48" cy="66" r="5" fill="#a597ff" stroke="#0d0d11" strokeWidth="2" />
      <circle cx="126" cy="50" r="5" fill="#d9a35b" stroke="#0d0d11" strokeWidth="2" />
      <rect x="66" y="64" width="50" height="18" rx="5" fill="rgba(12,12,16,0.85)" stroke="rgba(255,255,255,0.12)" />
      <text x="91" y="77" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="700" fontSize="10" fill="#f2f0ea">7,850 km</text>
    </svg>
  );
}
