/** Card art: a floor breaking up, two pieces facing off. */
export function CrumbleCover() {
  const holes = new Set([3, 8, 9, 15, 16, 22, 26, 31]);
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <defs>
        <radialGradient id="crY" cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#fffdf6" /><stop offset="1" stopColor="#bdb59f" /></radialGradient>
        <radialGradient id="crA" cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#8d9ab8" /><stop offset="1" stopColor="#2a3142" /></radialGradient>
      </defs>
      {Array.from({ length: 36 }, (_, i) => {
        const x = 34 + (i % 6) * 15.5;
        const y = 4 + Math.floor(i / 6) * 15.5;
        if (holes.has(i)) return <rect key={i} x={x + 4} y={y + 6} width="6" height="5" rx="1" fill="#22252e" opacity="0.5" transform={`rotate(${i * 17} ${x + 7} ${y + 8})`} />;
        return <rect key={i} x={x} y={y} width="13.5" height="13.5" rx="3" fill="#232733" stroke="#2f3442" />;
      })}
      <circle cx={34 + 1 * 15.5 + 6.75} cy={4 + 4 * 15.5 + 6.75} r="5.5" fill="url(#crY)" />
      <circle cx={34 + 4 * 15.5 + 6.75} cy={4 + 1 * 15.5 + 6.75} r="5.5" fill="url(#crA)" />
      <path d={`M${34 + 2 * 15.5 + 6.75} ${4 + 3 * 15.5 + 6.75} l15.5 -15.5`} stroke="#9be3b4" strokeWidth="1.4" strokeDasharray="2 2" />
    </svg>
  );
}
