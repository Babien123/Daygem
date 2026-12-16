import { COUNTRIES } from "@/games/landmass/logic";

/** Card art: Italy's outline, traced in white. */
export function OutlineCover() {
  const c = COUNTRIES.find((x) => x.name === "Italy")!;
  const [x0, y0, x1, y1] = c.box;
  const pad = (x1 - x0) * 0.1;
  return (
    <svg viewBox={`${x0 - pad * 6} ${y0 - pad} ${x1 - x0 + pad * 12} ${y1 - y0 + pad * 2}`} aria-hidden style={{ width: "100%", height: "100%" }}>
      <path d={c.d} fill="rgba(111,168,220,0.22)" stroke="#e9eef8" strokeWidth="1.4" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}
