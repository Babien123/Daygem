/** Card art: four lanes with glowing notes falling onto the hit line. */
export function LanesCover() {
  const colors = ["#ec6fd6", "#a68bff", "#5fc8f0", "#f4b860"];
  const notes: [number, number][] = [[0, 70], [1, 52], [2, 34], [3, 58], [1, 18], [2, 76]];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {[1, 2, 3].map((k) => (
        <line key={k} x1={32 + k * 24} x2={32 + k * 24} y1="6" y2="94" stroke="rgba(255,255,255,0.07)" />
      ))}
      <line x1="32" x2="128" y1="80" y2="80" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.5" />
      {colors.map((c, k) => (
        <rect key={k} x={36 + k * 24} y="75" width="16" height="10" rx="5" fill="none" stroke={c} strokeWidth="1.6" opacity="0.7" />
      ))}
      {notes.map(([lane, y], k) => (
        <rect key={k} x={36 + lane * 24} y={y - 5} width="16" height="10" rx="5" fill={colors[lane]} opacity={y > 60 ? 1 : 0.4 + y / 120} />
      ))}
      <circle cx="44" cy="80" r="11" fill="none" stroke="#fff" strokeWidth="1.5" opacity="0.6" />
    </svg>
  );
}
