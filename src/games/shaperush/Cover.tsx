import data from "@/games/data/cover-rush.json";

// Only the three shapes this cover draws (scripts/build-cover-geo.mjs).
const S = data as unknown as Record<string, { d: string; box: [number, number, number, number] }>;

/** Card art: three silhouettes fanned out like flash cards. */
export function ShapeRushCover() {
  return (
    <div style={{ position: "relative", width: "100%", height: "100%", background: "#0c0c0f" }}>
      {["Japan", "Chile", "Egypt"].map((name, k) => {
        const c = S[name]!;
        const [x0, y0, x1, y1] = c.box;
        const pad = Math.max(x1 - x0, y1 - y0) * 0.1;
        return (
          <svg
            key={name}
            viewBox={`${x0 - pad} ${y0 - pad} ${x1 - x0 + pad * 2} ${y1 - y0 + pad * 2}`}
            aria-hidden
            style={{ position: "absolute", top: "14%", left: `${8 + k * 28}%`, width: "36%", height: "72%", transform: `rotate(${(k - 1) * 8}deg)`, opacity: k === 1 ? 1 : 0.55 }}
          >
            <path d={c.d} fill={k === 1 ? "#2a3b52" : "#1f2530"} stroke="#e9eef8" strokeWidth="1.4" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
          </svg>
        );
      })}
    </div>
  );
}
