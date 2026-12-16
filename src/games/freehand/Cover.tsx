/** Card art: a hand-drawn circle, coloured by accuracy, with its score. */
export function FreehandCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <circle cx="80" cy="50" r="34" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1" strokeDasharray="3 3" />
      <path d="M80 15 C100 15 115 30 114.5 50 C114 70 99 85 80 84.5 C60 84 46 70 46 50 C46.5 31 59 16 79 15.5" fill="none" stroke="#5bd99a" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M114.5 50 C114 70 99 85 80 84.5" fill="none" stroke="#e8b24a" strokeWidth="3.2" strokeLinecap="round" />
      <text x="80" y="55" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="700" fontSize="15" fill="#f2f0ea">94.2%</text>
    </svg>
  );
}
