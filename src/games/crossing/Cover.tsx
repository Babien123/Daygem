import data from "@/games/data/cover-crossing.json";

// A small pre-cut map (scripts/build-geo-extra.mjs), not the whole game data.
const D = data as unknown as { land: { n: string; d: string }[]; line: string; yes: string[] };
const YES = new Set(D.yes);

/** Card art: the Equator drawn across Africa, the countries it crosses lit. */
export function CrossingCover() {
  return (
    <svg viewBox="505 236 150 100" aria-hidden style={{ width: "100%", height: "100%", background: "#0a0d12" }} preserveAspectRatio="xMidYMid slice">
      {D.land.map((c) => (
        <path key={c.n} d={c.d} fill={YES.has(c.n) ? "#2f6f8f" : "#23262e"} stroke="#0b0d11" strokeWidth="0.5" />
      ))}
      <path d={D.line} fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" style={{ filter: "drop-shadow(0 0 2px #6fa8dc)" }} />
    </svg>
  );
}
