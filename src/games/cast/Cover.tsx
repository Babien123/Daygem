import { iso, pts } from "@/games/kit/spatial-iso";

/** Card art: a few towers on a floor, throwing their shadows onto two walls. */
export function CastCover() {
  const A = 12;
  const P = (x: number, y: number, z: number) => {
    const [a, b] = iso(x, y, z, A);
    return [a + 80, b + 42] as const;
  };
  const h = [
    [3, 0, 1],
    [0, 2, 0],
    [1, 0, 0],
  ];
  const front = [3, 2, 1];
  const side = [3, 2, 1];
  const cubes: [number, number, number][] = [];
  for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) for (let z = 0; z < h[y]![x]!; z++) cubes.push([x, y, z]);
  cubes.sort((a, b) => a[0] + a[1] - (b[0] + b[1]) || a[2] - b[2]);
  const g = 0.35;
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <polygon points={pts(P(0, -g, 0), P(3, -g, 0), P(3, -g, 3.4), P(0, -g, 3.4))} fill="#15151b" stroke="#2a2a33" strokeWidth="0.8" />
      <polygon points={pts(P(-g, 0, 0), P(-g, 3, 0), P(-g, 3, 3.4), P(-g, 0, 3.4))} fill="#15151b" stroke="#2a2a33" strokeWidth="0.8" />
      {front.map((v, x) => (
        <polygon key={`f${x}`} points={pts(P(x, -g, 0), P(x + 1, -g, 0), P(x + 1, -g, v), P(x, -g, v))} fill="#6cc2c9" fillOpacity="0.35" stroke="#6cc2c9" strokeWidth="0.6" />
      ))}
      {side.map((v, y) => (
        <polygon key={`s${y}`} points={pts(P(-g, y, 0), P(-g, y + 1, 0), P(-g, y + 1, v), P(-g, y, v))} fill="#6cc2c9" fillOpacity="0.35" stroke="#6cc2c9" strokeWidth="0.6" />
      ))}
      <polygon points={pts(P(0, 0, 0), P(3, 0, 0), P(3, 3, 0), P(0, 3, 0))} fill="#1d1d24" stroke="#2e2e38" strokeWidth="0.8" />
      {cubes.map(([x, y, z]) => (
        <g key={`${x}${y}${z}`} stroke="#0c0c10" strokeWidth="0.6" strokeLinejoin="round">
          <polygon points={pts(P(x, y, z + 1), P(x + 1, y, z + 1), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1))} fill="#ecebf3" />
          <polygon points={pts(P(x, y + 1, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1))} fill="#b6b2c6" />
          <polygon points={pts(P(x + 1, y, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x + 1, y, z + 1))} fill="#8b86a0" />
        </g>
      ))}
      <circle cx={P(1.5, 4.2, 0.3)[0]} cy={P(1.5, 4.2, 0.3)[1]} r="3" fill="#f0c866" />
      <circle cx={P(4.2, 1.5, 0.3)[0]} cy={P(4.2, 1.5, 0.3)[1]} r="3" fill="#f0c866" />
    </svg>
  );
}
