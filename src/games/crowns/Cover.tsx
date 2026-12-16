/** Card art: a small coloured-region board with two crowns. */
export function CrownsCover() {
  const regions = [0, 0, 1, 1, 0, 2, 2, 1, 3, 2, 2, 1, 3, 3, 2, 2];
  const colors = ["#b9a7f5", "#f2b07a", "#8fd0c7", "#f0d77a"];
  const crowns = new Set([1, 7, 8, 14]);
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {regions.map((r, i) => (
        <rect key={i} x={50 + (i % 4) * 15} y={20 + Math.floor(i / 4) * 15} width="15" height="15" fill={colors[r]} stroke="rgba(0,0,0,0.25)" strokeWidth="0.5" />
      ))}
      {[...crowns].map((i) => (
        <path key={i} transform={`translate(${52.5 + (i % 4) * 15} ${22.5 + Math.floor(i / 4) * 15}) scale(0.42)`} d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 10H5L3 8z" fill="#121216" />
      ))}
    </svg>
  );
}
