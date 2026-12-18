/** Card art: the nine boards, two won, one glowing. */
export function NestedCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {Array.from({ length: 9 }, (_, b) => {
        const x = 41 + (b % 3) * 27;
        const y = 9 + Math.floor(b / 3) * 28;
        return (
          <g key={b}>
            <rect x={x} y={y} width="24" height="25" rx="4" fill={b === 5 ? "rgba(154,167,199,0.25)" : "#171a22"} stroke={b === 5 ? "#9aa7c7" : "#2b303d"} />
            {b === 0 && <circle cx={x + 12} cy={y + 12.5} r="7" fill="none" stroke="#f2efe6" strokeWidth="3" />}
            {b === 4 && <circle cx={x + 12} cy={y + 12.5} r="7" fill="none" stroke="#f2efe6" strokeWidth="3" />}
            {b === 2 && <path d={`M${x + 6} ${y + 6.5} l12 12 M${x + 18} ${y + 6.5} l-12 12`} stroke="#93a3c8" strokeWidth="3" strokeLinecap="round" />}
            {b === 5 && <circle cx={x + 5} cy={y + 5} r="2" fill="none" stroke="#f2efe6" strokeWidth="1.2" />}
            {b === 7 && <path d={`M${x + 17} ${y + 17} l4 4 M${x + 21} ${y + 17} l-4 4`} stroke="#93a3c8" strokeWidth="1.2" />}
          </g>
        );
      })}
      <path d="M53 21 L107 77" stroke="#9be3b4" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.6" />
    </svg>
  );
}
