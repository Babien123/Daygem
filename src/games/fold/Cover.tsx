/** Card art: a folded sheet with a punch, and the unfolded result. */
export function FoldCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect x="30" y="28" width="22" height="44" rx="2" fill="#d9d5cc" />
      <rect x="52" y="28" width="22" height="44" rx="2" fill="#f3f1ec" />
      <circle cx="63" cy="40" r="4" fill="#0d0d11" stroke="#6cc2c9" strokeWidth="1.5" />
      <path d="M80 50 h10 m-4 -4 l4 4 -4 4" stroke="#6cc2c9" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <rect x="96" y="28" width="44" height="44" rx="2" fill="#ecebe6" />
      <line x1="118" y1="28" x2="118" y2="72" stroke="rgba(0,0,0,0.2)" strokeDasharray="2 2" />
      <circle cx="107" cy="40" r="4" fill="#0d0d11" />
      <circle cx="129" cy="40" r="4" fill="#0d0d11" />
    </svg>
  );
}
