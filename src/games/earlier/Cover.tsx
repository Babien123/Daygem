/** Card art: two event cards on a timeline, the earlier one marked. */
export function EarlierCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <line x1="14" y1="82" x2="146" y2="82" stroke="#3a3a44" strokeWidth="2" />
      <circle cx="48" cy="82" r="4" fill="#5bd99a" />
      <circle cx="112" cy="82" r="4" fill="#c7b66a" />
      <rect x="18" y="18" width="60" height="50" rx="7" fill="rgba(91,217,154,0.14)" stroke="#5bd99a" />
      <text x="48" y="40" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="13" fill="#f2f0ea">1903</text>
      <rect x="30" y="49" width="36" height="4" rx="2" fill="#a8a6b4" />
      <rect x="82" y="18" width="60" height="50" rx="7" fill="#1f1f26" stroke="#3a3a44" />
      <text x="112" y="40" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="13" fill="#a8a6b4">1912</text>
      <rect x="94" y="49" width="36" height="4" rx="2" fill="#5a5a66" />
    </svg>
  );
}
