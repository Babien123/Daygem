/** Card art: two colour floods meeting across a grid with a rock wall. */
export function SpillCover() {
  const C = ["#d0605e", "#e0a63c", "#4fb38a", "#4f9fd6", "#9b7ae0", "#e7e1d1"];
  const cols = 10;
  const rows = 6;
  const cells = Array.from({ length: cols * rows }, (_, i) => {
    const r = Math.floor(i / cols);
    const c = i % cols;
    if ((c === 5 && (r === 1 || r === 2)) || (c === 4 && r === 4)) return -1;
    if (c + r * 0.8 < 4.2) return 10;
    if (c - r * 0.6 > 6.4) return 11;
    return (i * 7 + r * 3 + ((c * 5) % 4)) % 6;
  });
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {cells.map((k, i) => {
        const x = 20 + (i % cols) * 12.2;
        const y = 14 + Math.floor(i / cols) * 12.2;
        const fill = k === -1 ? "#0b0c0f" : k === 10 ? C[3] : k === 11 ? C[0] : C[k];
        const owned = k === 10 || k === 11;
        return <rect key={i} x={x} y={y} width="11" height="11" rx="2.2" fill={fill} opacity={owned ? 1 : k === -1 ? 1 : 0.42} stroke={k === 10 ? "#fffdf6" : k === 11 ? "#1a1d26" : "none"} strokeWidth="1" />;
      })}
    </svg>
  );
}
