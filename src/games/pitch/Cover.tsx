/** Card art: two note heads, the second a little higher, with an up arrow. */
export function PitchCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {[30, 40, 50, 60, 70].map((y) => (
        <line key={y} x1="20" x2="140" y1={y} y2={y} stroke="rgba(255,255,255,0.08)" />
      ))}
      <ellipse cx="60" cy="58" rx="13" ry="9.5" transform="rotate(-18 60 58)" fill="#3a3842" stroke="#6b6975" />
      <ellipse cx="100" cy="44" rx="13" ry="9.5" transform="rotate(-18 100 44)" fill="#ec6fd6" />
      <path d="M124 56V34m-6 6 6-6 6 6" stroke="#5bd99a" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
