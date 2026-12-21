/** Card art: a ball of light arcing off a crystal pad into a chain of gems. */
export function BounceCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect x="0" y="86" width="160" height="14" fill="#ef6b6b" opacity="0.12" />
      <path d="M36 70 Q62 6 104 40" fill="none" stroke="#c9c1ff" strokeWidth="1.4" strokeDasharray="3 4" opacity="0.7" />
      <line x1="24" y1="80" x2="50" y2="72" stroke="#a497ff" strokeWidth="4.5" strokeLinecap="round" opacity="0.55" />
      <line x1="24" y1="80" x2="50" y2="72" stroke="#f4f1ff" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M62 18 l5 6 l-3 7 h-4 l-3 -7z" fill="#5fd0b0" />
      <path d="M62 18 l5 6 h-10z" fill="#bff3e3" />
      <path d="M84 20 l5 6 l-3 7 h-4 l-3 -7z" fill="#f3cf6a" />
      <path d="M84 20 l5 6 h-10z" fill="#fff0bf" />
      <circle cx="104" cy="40" r="10" fill="#f4f1ff" opacity="0.12" />
      <circle cx="104" cy="40" r="5.5" fill="#f4f1ff" />
      <circle cx="102.4" cy="38.4" r="2" fill="#a497ff" />
      <g transform="translate(130 64)" fill="#ef6b6b">
        <path d="M-2 0 L0 -7 L2 0Z" />
        <path d="M-2 0 L0 -7 L2 0Z" transform="rotate(60)" />
        <path d="M-2 0 L0 -7 L2 0Z" transform="rotate(120)" />
        <path d="M-2 0 L0 -7 L2 0Z" transform="rotate(180)" />
        <path d="M-2 0 L0 -7 L2 0Z" transform="rotate(240)" />
        <path d="M-2 0 L0 -7 L2 0Z" transform="rotate(300)" />
      </g>
    </svg>
  );
}
