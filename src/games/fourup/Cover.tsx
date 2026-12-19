/** Card art: a corner of the frame with a diagonal four about to land. */
export function FourUpCover() {
  const grid = ["....a", "...ya", "..yaa", ".yays", "yaays"];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <defs>
        <radialGradient id="fuY" cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#fffdf6" /><stop offset="1" stopColor="#bdb59f" /></radialGradient>
        <radialGradient id="fuA" cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#8d9ab8" /><stop offset="1" stopColor="#2a3142" /></radialGradient>
      </defs>
      <rect x="40" y="10" width="86" height="86" rx="9" fill="#1a1d26" stroke="#3b4152" />
      {grid.flatMap((row, r) =>
        [...row].map((ch, c) => {
          const cx = 54 + c * 15;
          const cy = 24 + r * 15;
          const fill = ch === "y" ? "url(#fuY)" : ch === "a" ? "url(#fuA)" : ch === "s" ? "#454952" : "#0d0f14";
          return <circle key={`${r}${c}`} cx={cx} cy={cy} r="6" fill={fill} />;
        }),
      )}
      <line x1="54" y1="84" x2="99" y2="39" stroke="#9be3b4" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
      <circle cx="99" cy="6" r="6" fill="url(#fuY)" opacity="0.9" />
      <path d="M99 14 v8" stroke="#f2efe6" strokeOpacity="0.4" strokeDasharray="2 2" />
    </svg>
  );
}
