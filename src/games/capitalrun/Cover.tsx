import { ATLAS_BY_NAME, toMap, WORLD } from "@/games/kit/atlas";

const TRIP = ["Spain", "France", "Germany", "Poland", "Ukraine"];

/** Card art: a dotted road trip across Europe, capital to capital. */
export function CapitalRunCover() {
  const pts = TRIP.map((n) => toMap(ATLAS_BY_NAME.get(n)!.c));
  return (
    <svg viewBox="470 92 110 58" aria-hidden style={{ width: "100%", height: "100%", background: "#0a0d12" }} preserveAspectRatio="xMidYMid slice">
      {WORLD.countries.map((c) => (
        <path key={c.name} d={c.d} fill={c.name === "Ukraine" ? "#6fa8dc" : TRIP.includes(c.name) ? "#2f3a4a" : "#22262e"} stroke="#0a0d12" strokeWidth="0.3" />
      ))}
      <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke="#fff" strokeWidth="0.8" strokeDasharray="1.6 1.1" strokeLinecap="round" />
      {pts.map(([x, y], k) => (
        <circle key={k} cx={x} cy={y} r={k === pts.length - 1 ? 1.6 : 1.1} fill="#fff" />
      ))}
    </svg>
  );
}
