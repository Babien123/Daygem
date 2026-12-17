import data from "@/games/data/cover-nearer.json";

// A small pre-cut map (scripts/build-cover-geo.mjs), not the whole game data.
const D = data as unknown as { land: string[]; far: string; near: string; pins: [number, number][] };

/** Card art: London, with routes to New York and Cairo. */
export function NearerCover() {
  return (
    <svg viewBox="250 60 360 170" aria-hidden style={{ width: "100%", height: "100%", background: "#0a0d12" }} preserveAspectRatio="xMidYMid slice">
      {D.land.map((d, k) => (
        <path key={k} d={d} fill="#23262e" stroke="#0b0d11" strokeWidth="0.6" />
      ))}
      <path d={D.far} fill="none" stroke="#e5675f" strokeWidth="2.2" strokeLinecap="round" />
      <path d={D.near} fill="none" stroke="#4fbf8b" strokeWidth="2.2" strokeLinecap="round" />
      {D.pins.map(([x, y], k) => (
        <circle key={k} cx={x} cy={y} r={k === 0 ? 5 : 4} fill={k === 0 ? "#6fa8dc" : "#fff"} />
      ))}
    </svg>
  );
}
