/** Card art: a see-through cube with a slanted cut through it and the glass sheet around it. */
export function SliceCover() {
  // Isometric cube, side 30, centred at (80, 52).
  const c = (x: number, y: number, z: number) => [80 + (x - y) * 26, 52 + (x + y) * 13 - z * 30] as const;
  const p = (...ps: (readonly [number, number])[]) => ps.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const cut = [c(0, 0, 0.25), c(1, 0, 0.85), c(1, 1, 0.85), c(0, 1, 0.25)];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <g transform="translate(0 4)" stroke="#0b0b0f" strokeWidth="1" strokeLinejoin="round">
        <polygon points={p(c(0, 0, 1), c(1, 0, 1), c(1, 1, 1), c(0, 1, 1))} fill="#c9c7d8" fillOpacity="0.35" />
        <polygon points={p(c(0, 1, 0), c(1, 1, 0), c(1, 1, 1), c(0, 1, 1))} fill="#8e8ca2" fillOpacity="0.35" />
        <polygon points={p(c(1, 0, 0), c(1, 1, 0), c(1, 1, 1), c(1, 0, 1))} fill="#6c6a80" fillOpacity="0.35" />
        <line x1={c(0, 0, 0)[0]} y1={c(0, 0, 0)[1]} x2={c(0, 0, 1)[0]} y2={c(0, 0, 1)[1]} stroke="#9a98ad" strokeDasharray="2.5 2.5" strokeOpacity="0.6" />
        <line x1={c(0, 0, 0)[0]} y1={c(0, 0, 0)[1]} x2={c(1, 0, 0)[0]} y2={c(1, 0, 0)[1]} stroke="#9a98ad" strokeDasharray="2.5 2.5" strokeOpacity="0.6" />
        <line x1={c(0, 0, 0)[0]} y1={c(0, 0, 0)[1]} x2={c(0, 1, 0)[0]} y2={c(0, 1, 0)[1]} stroke="#9a98ad" strokeDasharray="2.5 2.5" strokeOpacity="0.6" />
        <polygon points={p(...cut)} fill="#8f80f5" fillOpacity="0.5" stroke="#d6ceff" strokeWidth="1.6" />
      </g>
      <polygon points="22,58 62,22 140,40 100,80" fill="#8f80f5" fillOpacity="0.1" stroke="#b9adff" strokeOpacity="0.5" strokeDasharray="4 3" />
    </svg>
  );
}
