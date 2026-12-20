/** Card art: a bomb ringed by its burning fuse, the spark racing towards the green. */
export function FuseCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <circle cx="80" cy="50" r="36" fill="none" stroke="#24242c" strokeWidth="6" />
      <path d="M80 14 A36 36 0 0 1 111.2 32" fill="none" stroke="#3fbf86" strokeOpacity="0.6" strokeWidth="11" />
      <path d="M80 14 A36 36 0 0 1 109.1 71.2" fill="none" stroke="#d8b57a" strokeWidth="4" strokeLinecap="round" />
      <circle cx="109.1" cy="71.2" r="7" fill="#ffb43c" opacity="0.5" />
      <circle cx="109.1" cy="71.2" r="3.4" fill="#fff6d8" />
      <line x1="80" y1="8" x2="80" y2="20" stroke="#ff6b5e" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="80" cy="54" r="17" fill="#16161b" stroke="#5bd99a" strokeWidth="2.5" />
      <rect x="75.5" y="33" width="9" height="6" rx="2" fill="#2c2c34" />
      <ellipse cx="73.5" cy="48" rx="5" ry="3" fill="#4a4a56" transform="rotate(-32 73.5 48)" />
    </svg>
  );
}
