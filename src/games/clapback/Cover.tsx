/** Card art: a rhythm grid with lit claps. */
export function ClapbackCover() {
  const hits = [0, 2, 3, 6];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {Array.from({ length: 8 }, (_, i) => (
        <rect key={i} x={18 + i * 16} y="38" width="13" height="24" rx="3" fill={hits.includes(i) ? "#ec6fd6" : i % 2 ? "#1d1d24" : "#26262e"} opacity={hits.includes(i) ? 0.9 : 1} />
      ))}
      <rect x="66" y="32" width="2" height="36" rx="1" fill="#fff" />
      {[0, 1, 2, 3].map((i) => (
        <circle key={i} cx={62 + i * 12} cy="80" r="3" fill={i === 0 ? "#fff" : "#44444e"} />
      ))}
    </svg>
  );
}
