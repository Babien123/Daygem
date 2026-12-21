/** Card art: a flag (Sweden-like cross) above four answer pills, one right. */
export function FlagsCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect x="52" y="10" width="56" height="36" rx="3" fill="#2b6cb0" />
      <rect x="69" y="10" width="9" height="36" fill="#f2c94c" />
      <rect x="52" y="23.5" width="56" height="9" fill="#f2c94c" />
      <rect x="52" y="10" width="56" height="36" rx="3" fill="none" stroke="#ffffff" strokeOpacity="0.18" />
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={i % 2 ? 82 : 26} y={i < 2 ? 56 : 78} width="52" height="16" rx="4" fill={i === 1 ? "#1f3a2e" : "#1f1f26"} stroke={i === 1 ? "#5bd99a" : "#3a3a44"} />
      ))}
      {[0, 1, 2, 3].map((i) => (
        <rect key={`t${i}`} x={(i % 2 ? 82 : 26) + 12} y={(i < 2 ? 56 : 78) + 6.5} width="28" height="3" rx="1.5" fill={i === 1 ? "#9be8c2" : "#5a5a66"} />
      ))}
    </svg>
  );
}
