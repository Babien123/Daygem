/** Card art: a safe door with a numbered dial, the pointer on top and one stop glowing. */
export function SafeCover() {
  const ticks = Array.from({ length: 30 }, (_, i) => i);
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <defs>
        <linearGradient id="safe-cover-door" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#34313f" />
          <stop offset="1" stopColor="#17161c" />
        </linearGradient>
        <radialGradient id="safe-cover-knob" cx="0.4" cy="0.3" r="0.9">
          <stop offset="0" stopColor="#4a4656" />
          <stop offset="1" stopColor="#16151b" />
        </radialGradient>
      </defs>
      <rect x="38" y="6" width="84" height="88" rx="12" fill="url(#safe-cover-door)" stroke="#0b0a0e" />
      {[[46, 14], [114, 14], [46, 86], [114, 86]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="3" fill="#5a5668" />
      ))}
      <circle cx="80" cy="52" r="33" fill="#5a5668" />
      <circle cx="80" cy="52" r="31" fill="#1d1c24" />
      <g transform="translate(80 52) rotate(-24)">
        {ticks.map((t) => (
          <line key={t} x1="0" y1="-30" x2="0" y2={t % 5 === 0 ? -24 : -27} stroke={t % 5 === 0 ? "#e9e6f2" : "#5b5768"} strokeWidth={t % 5 === 0 ? 1.6 : 1} transform={`rotate(${t * 12})`} />
        ))}
        <circle cx="0" cy="-32" r="2.6" fill="#5fd98a" transform="rotate(84)" />
      </g>
      <circle cx="80" cy="52" r="15" fill="url(#safe-cover-knob)" stroke="#0d0c11" />
      <circle cx="80" cy="52" r="4" fill="#1a1920" stroke="#3e3b4a" />
      <path d="M80 21 L76 13 H84 Z" fill="#c98bd9" />
      <path d="M128 44 a10 10 0 1 1 -4 -8" fill="none" stroke="#c98bd9" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
      <path d="M124 31 l1 6 l-6 0" fill="none" stroke="#c98bd9" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.8" />
    </svg>
  );
}
