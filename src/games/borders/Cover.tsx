import data from "@/games/data/cover-borders.json";

// Only the countries this cover draws (scripts/build-cover-geo.mjs), not the whole map.
const LAND = data as { d: string; t: string }[];
const FILL: Record<string, string> = { lit: "#6fa8dc", found: "#3f8f6c", near: "#2f3440", "": "#22262e" };

/** Card art: Germany lit up, three neighbours already found. */
export function BordersCover() {
  return (
    <svg viewBox="486 86 64 44" aria-hidden style={{ width: "100%", height: "100%", background: "#0a0d12" }} preserveAspectRatio="xMidYMid slice">
      {LAND.map((c, k) => (
        <path key={k} d={c.d} fill={FILL[c.t]} stroke="#0a0d12" strokeWidth="0.25" />
      ))}
    </svg>
  );
}
