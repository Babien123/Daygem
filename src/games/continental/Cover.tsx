import data from "@/games/data/cover-continental.json";

// A small pre-cut map (scripts/build-cover-geo.mjs), not the whole game data.
const LAND = data as { d: string; c: string }[];
const COLOR: Record<string, string> = { "North America": "#6fa8dc", Europe: "#a597ff", Asia: "#e5675f", "South America": "#4fbf8b", Africa: "#e0a54a", Oceania: "#6cc2c9" };

/** Card art: Europe and Africa painted by continent, with a few countries still grey. */
export function ContinentalCover() {
  return (
    <svg viewBox="420 60 260 330" aria-hidden style={{ width: "100%", height: "100%", background: "#0a0d12" }} preserveAspectRatio="xMidYMid slice">
      {LAND.map((c, k) => (
        <path key={k} d={c.d} fill={COLOR[c.c] ?? "#262a33"} stroke="#0a0d12" strokeWidth="0.8" />
      ))}
    </svg>
  );
}
