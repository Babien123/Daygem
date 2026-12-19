import { faceMatrix } from "@/games/kit/spatial-iso";

/** Card art: a lettered cube beside a flat net. */
export function NetCover() {
  const A = 22;
  const faces: { c: [number, number, number]; u: [number, number, number]; v: [number, number, number]; fill: string; d: string }[] = [
    { c: [0, 0, 0.5], u: [1, 0, 0], v: [0, 1, 0], fill: "#efece5", d: "M3.2 8.2 V1.8 H7.2 M3.2 5 H6.4" },
    { c: [0, 0.5, 0], u: [1, 0, 0], v: [0, 0, -1], fill: "#c0bdb6", d: "M3.4 1.8 V8.2 H7.2" },
    { c: [0.5, 0, 0], u: [0, -1, 0], v: [0, 0, -1], fill: "#9a9792", d: "M3.2 8.2 V1.8 H5.6 Q7.4 1.8 7.4 3.7 Q7.4 5.6 5.6 5.6 H3.2" },
  ];
  const net: [number, number][] = [[1, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2]];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <g transform="translate(46 52)">
        {faces.map((f, i) => (
          <g key={i} transform={faceMatrix(f.c, f.u, f.v, A)}>
            <rect x="-0.5" y="-0.5" width="1" height="1" fill={f.fill} stroke="#0b0b0e" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            <path d={f.d} transform="scale(0.1) translate(-5 -5)" fill="none" stroke="#16161b" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        ))}
      </g>
      <g transform="translate(88 26)">
        {net.map(([x, y], i) => (
          <rect key={i} x={x * 15 + 0.6} y={y * 15 + 0.6} width="13.8" height="13.8" rx="1.6" fill={i === 2 ? "#6cc2c9" : "#3a3a44"} />
        ))}
      </g>
    </svg>
  );
}
