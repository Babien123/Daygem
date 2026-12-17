import warmer from "@/games/data/cover-warmer.json";

// Only the countries inside the crop (scripts/build-cover-geo.mjs), not the whole world map.
const SHAPES = warmer as { d: string; name?: string }[];

/** Card art: Europe and Africa with guesses warming toward a target. */
export function WarmerCover() {
  const heat: Record<string, string> = {
    Brazil: "rgb(74,98,128)",
    Russia: "rgb(111,168,220)",
    Egypt: "rgb(224,165,74)",
    Sudan: "rgb(229,103,95)",
    Chad: "rgb(214,48,49)",
    Niger: "#8b7cf6",
  };
  return (
    <svg viewBox="330 120 380 300" aria-hidden style={{ width: "100%", height: "100%" }}>
      {SHAPES.map((c, i) => (
        <path key={i} d={c.d} fill={(c.name && heat[c.name]) || "#24242b"} stroke="#34343d" strokeWidth="0.6" />
      ))}
    </svg>
  );
}
