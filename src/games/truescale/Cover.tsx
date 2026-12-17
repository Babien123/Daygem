import shapes from "@/games/data/cover-shapes.json";

// Only the shapes this cover draws (scripts/build-cover-geo.mjs), not the whole game data.
const S = shapes as unknown as Record<string, { d: string; unit: number; box: [number, number, number, number] }>;

/** Card art: Spain at true scale beside a resized Germany with its real outline dashed. */
export function TrueScaleCover() {
  const a = S.Spain!;
  const b = S.Germany!;
  const E = Math.max(...a.box.map(Math.abs)) * a.unit * 1.25;
  return (
    <svg viewBox={`${-E * 2.3} ${-E} ${E * 4.6} ${E * 2}`} aria-hidden style={{ width: "100%", height: "100%" }}>
      <g transform={`translate(${-E * 1.05} 0)`}>
        <path d={a.d} transform={`scale(${a.unit})`} fill="rgba(233,230,223,0.12)" stroke="#e9e6df" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      </g>
      <g transform={`translate(${E * 1.05} 0)`}>
        <path d={b.d} transform={`scale(${b.unit * 0.8})`} fill="rgba(139,124,246,0.32)" stroke="#a597ff" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <path d={b.d} transform={`scale(${b.unit})`} fill="none" stroke="#fff" strokeWidth="1" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
      </g>
    </svg>
  );
}
