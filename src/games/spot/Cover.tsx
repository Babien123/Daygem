/** Card art: two tiny houses side by side, one difference circled. */
export function SpotCover() {
  const pic = (dx: number, alt: boolean) => (
    <g transform={`translate(${dx} 18)`}>
      <rect width="66" height="64" rx="7" fill="#5a8fd0" />
      <rect y="42" width="66" height="22" fill="#6db35a" />
      <circle cx="52" cy="14" r="6" fill="#f5cf4a" />
      <rect x="12" y="28" width="24" height="16" fill="#f3f1ea" />
      <path d="M9 28 L24 17 L39 28 Z" fill={alt ? "#4d86e8" : "#e5484d"} />
      <rect x="21" y="35" width="6" height="9" fill="#9a6cf0" />
      <rect x="47" y="34" width="3" height="10" fill="#7a4e33" />
      <circle cx="48.5" cy="30" r="8" fill="#2b7a43" />
      {!alt && <circle cx="51" cy="28" r="1.6" fill="#e5484d" />}
    </g>
  );
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {pic(9, false)}
      {pic(85, true)}
      <circle cx="109" cy="40" r="11" fill="none" stroke="#6ff0b0" strokeWidth="2.2" />
    </svg>
  );
}
