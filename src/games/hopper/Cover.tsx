/** Card art: a runner mid-jump over a gap, with a spike and coins ahead. */
export function HopperCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect x="0" y="72" width="58" height="28" fill="#2a2c35" />
      <rect x="82" y="72" width="78" height="28" fill="#2a2c35" />
      <rect x="0" y="72" width="58" height="1.5" fill="#e08fb0" />
      <rect x="82" y="72" width="78" height="1.5" fill="#e08fb0" />
      <path d="M118 72 L124 62 L130 72 Z" fill="#e5675f" />
      <rect x="62" y="38" width="11" height="11" rx="2.4" fill="#fff4fa" transform="rotate(25 67 43)" />
      <path d="M40 60 Q52 30 66 40" fill="none" stroke="#fff" strokeOpacity="0.2" strokeDasharray="2 3" />
      {[92, 101, 110].map((x) => (
        <circle key={x} cx={x} cy="50" r="3" fill="#f0d77a" />
      ))}
    </svg>
  );
}
