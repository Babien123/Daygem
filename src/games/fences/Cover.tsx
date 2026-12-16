/** Card art: a corner of the field with two claimed plots. */
export function FencesCover() {
  const posts = [];
  for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) posts.push([46 + x * 26, 20 + y * 26] as const);
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect x="49" y="23" width="20" height="20" rx="4" fill="#a99bff" opacity="0.3" />
      <rect x="75" y="49" width="20" height="20" rx="4" fill="#8b95ad" opacity="0.28" />
      <g strokeWidth="4" strokeLinecap="round">
        <path d="M46 20 H72 V46 H46 Z" stroke="#a99bff" fill="none" />
        <path d="M72 46 H98 V72 H72 Z" stroke="#8b95ad" fill="none" />
        <path d="M98 20 H124" stroke="#a99bff" />
        <path d="M124 46 V72" stroke="#8b95ad" />
        <path d="M98 46 H124" stroke="#a99bff" strokeDasharray="5 5" opacity="0.7" />
      </g>
      {posts.map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r="3.2" fill="#d8d4c8" />
      ))}
    </svg>
  );
}
