import data from "@/games/data/cover-capitalrun.json";

// A small pre-cut map (scripts/build-cover-geo.mjs), not the whole game data.
const D = data as unknown as { land: { d: string; t: string }[]; stops: [number, number][] };
const FILL: Record<string, string> = { here: "#6fa8dc", visited: "#2f3a4a", "": "#22262e" };

/** Card art: a dotted road trip across Europe, capital to capital. */
export function CapitalRunCover() {
  return (
    <svg viewBox="470 92 110 58" aria-hidden style={{ width: "100%", height: "100%", background: "#0a0d12" }} preserveAspectRatio="xMidYMid slice">
      {D.land.map((c, k) => (
        <path key={k} d={c.d} fill={FILL[c.t]} stroke="#0a0d12" strokeWidth="0.3" />
      ))}
      <polyline points={D.stops.map((p) => p.join(",")).join(" ")} fill="none" stroke="#fff" strokeWidth="0.8" strokeDasharray="1.6 1.1" strokeLinecap="round" />
      {D.stops.map(([x, y], k) => (
        <circle key={k} cx={x} cy={y} r={k === D.stops.length - 1 ? 1.6 : 1.1} fill="#fff" />
      ))}
    </svg>
  );
}
