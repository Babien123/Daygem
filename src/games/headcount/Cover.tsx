import { createRng } from "@/platform/rng";

/** Card art: four mini panels, the busiest one lit. */
export function HeadcountCover() {
  const rng = createRng("headcount-cover");
  const counts = [9, 14, 11, 7];
  const panels = counts.map((n, i) => ({
    x: 18 + (i % 2) * 64 + Math.floor(i / 2) * 0,
    y: 8 + Math.floor(i / 2) * 0,
    dots: Array.from({ length: n }, () => ({ x: rng.range(5, 41), y: rng.range(5, 31), r: rng.range(1.3, 2.4) })),
  }));
  return (
    <svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid meet" aria-hidden style={{ width: "100%", height: "100%" }}>
      {panels.map((p, i) => {
        const x = 26 + (i % 2) * 56;
        const y = 6 + Math.floor(i / 2) * 41;
        const lit = i === 1;
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            <rect width="46" height="36" rx="5" fill={lit ? "rgba(139,124,246,0.12)" : "rgba(255,255,255,0.03)"} stroke={lit ? "#8b7cf6" : "rgba(255,255,255,0.12)"} strokeWidth="0.8" />
            {p.dots.map((d, j) => (
              <circle key={j} cx={d.x} cy={d.y} r={d.r} fill={lit ? "#a597ff" : "rgba(244,244,246,0.75)"} />
            ))}
          </g>
        );
      })}
    </svg>
  );
}
