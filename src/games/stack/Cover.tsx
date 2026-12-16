/** Card art: a stepped tower with a block sliding in and a slice falling off. */
export function StackCover() {
  const blocks = [
    [56, 48],
    [58, 44],
    [60, 41],
    [60, 41],
    [63, 36],
  ];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {blocks.map(([x, w], i) => (
        <rect key={i} x={x} y={82 - i * 9} width={w} height="8.2" rx="1" fill={`oklch(${72 - i * 2}% 0.14 ${285 + i * 9})`} />
      ))}
      <rect x="74" y="28" width="36" height="8.2" rx="1" fill="oklch(62% 0.14 330)" />
      <rect x="101" y="44" width="6" height="8.2" rx="1" fill="oklch(66% 0.14 312)" transform="rotate(18 104 48)" opacity="0.7" />
    </svg>
  );
}
