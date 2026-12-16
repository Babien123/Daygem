/** Card art: a paddle, a ball's dotted path, and a glowing gem. */
export function RicochetCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <circle cx="112" cy="26" r="14" fill="rgba(111,214,200,0.18)" />
      <path d="M112 17l7 9-7 9-7-9z" fill="#6fd6c8" />
      <path d="M70 80 L46 46 L104 30" fill="none" stroke="rgba(220,210,255,0.5)" strokeDasharray="2 4" strokeWidth="1.5" />
      <circle cx="70" cy="78" r="3.5" fill="#f4f1ff" />
      <rect x="52" y="84" width="40" height="6" rx="3" fill="#8b7cf6" />
    </svg>
  );
}
