/** Card art: a stopwatch ring three-quarters swept, with a fading time. */
export function DeadOnCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <circle cx="80" cy="50" r="34" fill="none" stroke="#26262e" strokeWidth="4" />
      <circle cx="80" cy="50" r="34" fill="none" stroke="#d9a35b" strokeWidth="5" strokeLinecap="round" strokeDasharray="160 214" transform="rotate(-90 80 50)" />
      <text x="80" y="56" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="700" fontSize="17" fill="#f2f0ea" opacity="0.55">5.00</text>
    </svg>
  );
}
