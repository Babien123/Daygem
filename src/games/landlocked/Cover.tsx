import data from "@/games/data/cover-landlocked.json";

// A small pre-cut map (scripts/build-geo-extra.mjs), not the whole game data.
const D = data as unknown as { land: { n: string; d: string }[] };
const LIT = new Set(["Bolivia", "Paraguay"]);

/** Card art: South America, with its two landlocked countries lit. */
export function LandlockedCover() {
  return (
    <svg viewBox="268 318 124 78" aria-hidden style={{ width: "100%", height: "100%", background: "#0a1420" }} preserveAspectRatio="xMidYMid slice">
      {D.land.map((c) => (
        <path key={c.n} d={c.d} fill={LIT.has(c.n) ? "#c9a46a" : "#23262e"} stroke="#0b0d11" strokeWidth="0.5" />
      ))}
    </svg>
  );
}
