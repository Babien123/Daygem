import { ATLAS, WORLD } from "@/games/kit/atlas";

const COLOR: Record<string, string> = { "North America": "#6fa8dc", Europe: "#a597ff", Asia: "#e5675f", "South America": "#4fbf8b", Africa: "#e0a54a", Oceania: "#6cc2c9" };
const CONT = new Map(ATLAS.map((c) => [c.name, c.cont]));

/** Card art: the world, painted by continent, with a few countries still grey. */
export function ContinentalCover() {
  return (
    <svg viewBox={`0 30 ${WORLD.width} ${WORLD.height - 50}`} aria-hidden style={{ width: "100%", height: "100%", background: "#0a0d12" }} preserveAspectRatio="xMidYMid slice">
      {WORLD.countries.map((c, k) => {
        const cont = CONT.get(c.name);
        const fill = cont && k % 5 !== 0 ? COLOR[cont] : "#262a33";
        return <path key={c.name} d={c.d} fill={fill} stroke="#0a0d12" strokeWidth="0.6" />;
      })}
    </svg>
  );
}
