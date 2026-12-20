/** Card art: a crescent hanging from a pin, its balance point glowing below in the hollow. */
export function FulcrumCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <line x1="80" y1="0" x2="80" y2="22" stroke="rgba(255,255,255,0.55)" strokeWidth="1.2" />
      <path d="M58 24 A34 34 0 1 0 102 24 A27 27 0 1 1 58 24 Z" fill="#2f2a39" stroke="#f2f0ea" strokeWidth="2" strokeLinejoin="round" />
      <line x1="80" y1="22" x2="80" y2="66" stroke="#ffe39a" strokeWidth="1.5" strokeDasharray="3 3" />
      <circle cx="80" cy="66" r="10" fill="none" stroke="rgba(255,227,154,0.35)" strokeWidth="1.2" />
      <circle cx="80" cy="66" r="4.5" fill="#ffe39a" />
      <circle cx="80" cy="22" r="3.5" fill="#ffffff" stroke="#0c0c0f" strokeWidth="1" />
      <path d="M14 88 L146 88" stroke="var(--cat-estimation)" strokeWidth="1.5" opacity="0.35" />
    </svg>
  );
}
