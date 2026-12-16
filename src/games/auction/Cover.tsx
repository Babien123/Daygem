/** Card art: a gavel over three lots. */
export function AuctionCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {[["#9fc0f2", 40], ["#f0c866", 80], ["#f2a0b4", 120]].map(([c, x], i) => (
        <g key={i}>
          <rect x={(x as number) - 16} y="56" width="32" height="30" rx="6" fill="#1d1d23" stroke={c as string} strokeOpacity="0.5" />
          <circle cx={x as number} cy="71" r="7" fill="none" stroke={c as string} strokeWidth="2" />
        </g>
      ))}
      <g transform="rotate(-28 92 30)">
        <rect x="70" y="20" width="34" height="14" rx="3" fill="#b08a5a" />
        <rect x="85" y="34" width="5" height="26" rx="2" fill="#8a6a42" />
      </g>
      <circle cx="132" cy="22" r="7" fill="#f0c866" />
      <circle cx="142" cy="30" r="5" fill="#d9a93c" />
    </svg>
  );
}
