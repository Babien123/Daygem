/** Card art: a few shapes, one of them marked as changed. */
export function ShiftCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <circle cx="40" cy="34" r="10" fill="#6fa8f2" />
      <rect x="66" y="56" width="18" height="18" rx="3" fill="#f0c866" />
      <path d="M118 22 L130 42 H106 Z" fill="#4fbf8b" />
      <path d="M44 62 L54 72 L44 82 L34 72 Z" fill="#b9a7f5" />
      <circle cx="112" cy="70" r="10" fill="#e5675f" />
      <rect x="98" y="56" width="28" height="28" rx="8" fill="none" stroke="#4fbf8b" strokeWidth="2" strokeDasharray="4 3" />
    </svg>
  );
}
