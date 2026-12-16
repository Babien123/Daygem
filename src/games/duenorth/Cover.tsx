import { toMap, WORLD } from "@/games/kit/atlas";
import { WorldMap } from "@/games/kit/WorldMap";

const PINS: [string, number, number][] = [
  ["#8b7cf6", 12.5, 41.9],
  ["#6fa8dc", -74, 40.7],
  ["#d9a35b", 139.7, 35.7],
  ["#e08fb0", -43.2, -22.9],
];

/** Card art: four cities on their parallels. */
export function DueNorthCover() {
  return (
    <div style={{ width: "100%", height: "100%", background: "#0a0d12" }}>
      <WorldMap viewBox={[0, 40, WORLD.width, 420]}>
        {PINS.map(([c, lon, lat]) => {
          const [x, y] = toMap([lon, lat]);
          return (
            <g key={c}>
              <line x1={0} x2={WORLD.width} y1={y} y2={y} stroke={c} strokeWidth="2.5" strokeDasharray="10 8" opacity="0.85" />
              <circle cx={x} cy={y} r="9" fill={c} stroke="#fff" strokeWidth="2.5" />
            </g>
          );
        })}
      </WorldMap>
    </div>
  );
}
