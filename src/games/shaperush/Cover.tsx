import { COUNTRIES } from "@/games/landmass/logic";

/** Card art: three silhouettes fanned out like flash cards. */
export function ShapeRushCover() {
  const pick = ["Japan", "Chile", "Egypt"].map((n) => COUNTRIES.find((c) => c.name === n)).filter((c) => !!c);
  return (
    <div style={{ position: "relative", width: "100%", height: "100%", background: "#0c0c0f" }}>
      {pick.map((c, k) => {
        const [x0, y0, x1, y1] = c!.box;
        const pad = Math.max(x1 - x0, y1 - y0) * 0.1;
        return (
          <svg
            key={c!.name}
            viewBox={`${x0 - pad} ${y0 - pad} ${x1 - x0 + pad * 2} ${y1 - y0 + pad * 2}`}
            aria-hidden
            style={{ position: "absolute", top: "14%", left: `${8 + k * 28}%`, width: "36%", height: "72%", transform: `rotate(${(k - 1) * 8}deg)`, opacity: k === 1 ? 1 : 0.55 }}
          >
            <path d={c!.d} fill={k === 1 ? "#2a3b52" : "#1f2530"} stroke="#e9eef8" strokeWidth="1.4" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
          </svg>
        );
      })}
    </div>
  );
}
