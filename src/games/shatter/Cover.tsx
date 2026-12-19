/** Card art: a gem split in two by a swipe, with a bomb waiting below. */
export function ShatterCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <path d="M18 82 Q70 30 142 18" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.85" />
      <path d="M18 82 Q70 30 142 18" stroke="#a497ff" strokeWidth="8" strokeLinecap="round" fill="none" opacity="0.25" />
      <g transform="translate(66 40) rotate(-20)">
        <path d="M-12 -2 L-6 -12 L6 -12 L12 -2Z" fill="#5fd0b0" />
        <path d="M-12 -2 L12 -2 L8 -1 L-8 -1Z" fill="#a6f0da" />
      </g>
      <g transform="translate(82 54) rotate(-20)">
        <path d="M-12 2 L12 2 L0 16Z" fill="#3c9e84" />
      </g>
      <g transform="translate(118 74)">
        <circle r="9" fill="#1d1b26" stroke="#ef6b6b" strokeWidth="1.5" />
        <path d="M5 -7 q4 -5 8 -3" stroke="#f3cf6a" strokeWidth="1.5" fill="none" />
        <circle cx="13" cy="-10" r="2" fill="#f3cf6a" />
      </g>
      <g transform="translate(34 30)"><path d="M-7 -1 L-3 -7 L3 -7 L7 -1 L0 8Z" fill="#f08fb8" /></g>
      <circle cx="104" cy="32" r="1.5" fill="#fff" />
      <circle cx="96" cy="26" r="1" fill="#fff" />
    </svg>
  );
}
