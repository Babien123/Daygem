/** Card art: two population cards with more/fewer arrows. */
export function MoreOrLessCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect x="18" y="20" width="58" height="60" rx="9" fill="#17171c" stroke="rgba(255,255,255,0.1)" />
      <rect x="84" y="20" width="58" height="60" rx="9" fill="#17171c" stroke="#5bd99a" />
      <text x="47" y="44" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="700" fontSize="9" fill="#f2f0ea">Sweden</text>
      <text x="47" y="60" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="650" fontSize="10" fill="#a597ff">10.4M</text>
      <text x="113" y="44" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="700" fontSize="9" fill="#f2f0ea">Peru</text>
      <path d="M106 58 l7 -8 l7 8 z" fill="#5bd99a" />
      <path d="M106 64 l7 8 l7 -8 z" fill="#d9534a" opacity="0.5" />
    </svg>
  );
}
