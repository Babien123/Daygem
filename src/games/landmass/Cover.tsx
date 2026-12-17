import shapes from "@/games/data/cover-shapes.json";

// Only the shapes this cover draws (scripts/build-cover-geo.mjs), not the whole game data.
const S = shapes as unknown as Record<string, { d: string; unit: number; box: [number, number, number, number] }>;

/** Card art: Indonesia laid over Brazil at true scale. */
export function LandmassCover() {
  const big = S.Brazil!;
  const small = S.Indonesia!;
  const ext = (c: typeof big) => Math.max(...c.box.map(Math.abs)) * c.unit;
  const E = Math.max(ext(big), ext(small)) * 1.05;
  return (
    <svg viewBox={`${-E * 1.4} ${-E * 1.02} ${E * 2.8} ${E * 2.04}`} aria-hidden style={{ width: "100%", height: "100%" }}>
      <path d={big.d} transform={`scale(${big.unit})`} fill="rgba(233,230,223,0.10)" stroke="#e9e6df" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      <path d={small.d} transform={`scale(${small.unit})`} fill="rgba(165,151,255,0.28)" stroke="#a597ff" strokeWidth="1" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
