import data from "@/games/data/cover-dropin.json";

// A small pre-cut map (scripts/build-geo-extra.mjs), not the whole game data.
const D = data as unknown as { land: string[]; piece: string; c: [number, number] };

/** Card art: Europe with no borders, Italy lifted out and hovering beside its spot. */
export function DropInCover() {
  return (
    <svg viewBox="482 100 96 58" aria-hidden style={{ width: "100%", height: "100%", background: "#0a0d12" }} preserveAspectRatio="xMidYMid slice">
      {D.land.map((d, k) => (
        <path key={k} d={d} fill="#262a33" stroke="#262a33" strokeWidth="0.4" />
      ))}
      <path d={D.piece} fill="none" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="0.5" strokeDasharray="1 1" />
      <g transform="translate(-22 -6) rotate(-10 530 133)">
        <path d={D.piece} fill="#8b7cf6" fillOpacity="0.8" stroke="#e9e4ff" strokeWidth="0.5" style={{ filter: "drop-shadow(0 3px 3px rgba(0,0,0,.6))" }} />
      </g>
    </svg>
  );
}
