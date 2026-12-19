/** Card art: a crystal moth threading a gap between pillars. */
export function FlutterCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <defs>
        <linearGradient id="flP" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#3b3560" /><stop offset="0.5" stopColor="#6a5fb8" /><stop offset="1" stopColor="#2a2548" /></linearGradient>
      </defs>
      <rect x="92" y="0" width="18" height="34" fill="url(#flP)" />
      <path d="M92 34 L101 42 L110 34Z" fill="#6a5fb8" />
      <rect x="92" y="70" width="18" height="30" fill="url(#flP)" />
      <path d="M92 70 L101 62 L110 70Z" fill="#6a5fb8" />
      <path d="M101 48 l4 4 l-4 5 l-4 -5z" fill="#f3cf6a" />
      <g transform="translate(60 56)">
        <ellipse cx="-4" cy="-5" rx="9" ry="5" fill="#a6f0da" opacity="0.55" transform="rotate(-30)" />
        <ellipse cx="4" cy="-5" rx="9" ry="5" fill="#a497ff" opacity="0.55" transform="rotate(25)" />
        <path d="M0 -5 L4 0 L0 6 L-4 0Z" fill="#f4f1ff" />
      </g>
      <path d="M24 70 Q40 50 58 58" stroke="#ffffff" strokeOpacity="0.2" strokeDasharray="2 3" fill="none" />
    </svg>
  );
}
