import { WORLD } from "@/games/kit/atlas";

const LIT = "Germany";
const NEAR = new Set(["France", "Poland", "Austria", "Czechia", "Switzerland", "Netherlands", "Belgium", "Denmark"]);
const FOUND = new Set(["France", "Poland", "Austria"]);

/** Card art: Germany lit up, three neighbours already found. */
export function BordersCover() {
  return (
    <svg viewBox="486 86 64 44" aria-hidden style={{ width: "100%", height: "100%", background: "#0a0d12" }} preserveAspectRatio="xMidYMid slice">
      {WORLD.countries.map((c) => (
        <path
          key={c.name}
          d={c.d}
          fill={c.name === LIT ? "#6fa8dc" : FOUND.has(c.name) ? "#3f8f6c" : NEAR.has(c.name) ? "#2f3440" : "#22262e"}
          stroke="#0a0d12"
          strokeWidth="0.25"
        />
      ))}
    </svg>
  );
}
