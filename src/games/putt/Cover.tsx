/** Card art: a green with a banked dotted line into the cup. */
export function PuttCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <defs>
        <linearGradient id="puG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2f6b55" /><stop offset="1" stopColor="#1f4a3b" /></linearGradient>
      </defs>
      <rect x="18" y="10" width="124" height="80" rx="6" fill="url(#puG)" stroke="#c9a46a" strokeWidth="3" />
      <rect x="18" y="46" width="70" height="4" fill="#c9a46a" />
      <ellipse cx="112" cy="70" rx="14" ry="7" fill="#e3cf9a" opacity="0.8" />
      <path d="M40 76 L104 50 L58 26" stroke="#ffffff" strokeWidth="1.6" strokeDasharray="2 3" fill="none" opacity="0.8" />
      <circle cx="40" cy="76" r="3.5" fill="#ffffff" />
      <circle cx="56" cy="26" r="4.5" fill="#0d1512" />
      <path d="M57 26 V8" stroke="#f4f1ff" strokeWidth="1.2" />
      <path d="M57 8 L70 12 L57 16Z" fill="#f08fb8" />
    </svg>
  );
}
