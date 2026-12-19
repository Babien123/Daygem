/** Card art: a small stack with an eye, and the outline it sees. */
export function ViewpointCover() {
  const A = 11;
  const P = (x: number, y: number, z: number) => [(x - y) * A, ((x + y) * A) / 2 - z * A] as const;
  const pts = (...ps: (readonly [number, number])[]) => ps.map((p) => p.join(",")).join(" ");
  const h = [[2, 1], [3, 1]];
  const cubes: [number, number, number][] = [];
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) for (let z = 0; z < h[y]![x]!; z++) cubes.push([x, y, z]);
  cubes.sort((a, b) => a[0] + a[1] + a[2] - (b[0] + b[1] + b[2]) || a[2] - b[2]);
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <g transform="translate(52 62)" stroke="#0c1416" strokeWidth="0.8">
        {cubes.map(([x, y, z], i) => (
          <g key={i}>
            <polygon points={pts(P(x + 1, y, z + 1), P(x + 1, y + 1, z + 1), P(x + 1, y + 1, z), P(x + 1, y, z))} fill="#2c5a5e" />
            <polygon points={pts(P(x, y + 1, z + 1), P(x + 1, y + 1, z + 1), P(x + 1, y + 1, z), P(x, y + 1, z))} fill="#4a8a90" />
            <polygon points={pts(P(x, y, z + 1), P(x + 1, y, z + 1), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1))} fill="#9cd8dd" />
          </g>
        ))}
        <circle cx={P(1, 3.4, 0)[0]} cy={P(1, 3.4, 0)[1]} r="6" fill="#f0c866" />
        <circle cx={P(1, 3.4, 0)[0]} cy={P(1, 3.4, 0)[1]} r="2" fill="#0b0b0e" stroke="none" />
      </g>
      <g transform="translate(104 34)">
        {[[0, 2], [1, 1]].map(([x, k]) => Array.from({ length: k! }, (_, j) => <rect key={`${x}-${j}`} x={x! * 13} y={26 - (j + 1) * 13} width="12" height="12" rx="1.6" fill="#e9e6df" />))}
        <rect x="-2" y="26.5" width="30" height="1.6" fill="#f0c866" />
      </g>
    </svg>
  );
}
