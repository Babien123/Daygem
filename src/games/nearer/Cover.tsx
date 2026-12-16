import { greatCirclePath, toMap } from "@/games/kit/atlas";
import { WorldMap } from "@/games/kit/WorldMap";

const FROM: [number, number] = [-0.13, 51.5];
const A: [number, number] = [-74, 40.7];
const B: [number, number] = [31.2, 30];

/** Card art: London, with routes to New York and Cairo. */
export function NearerCover() {
  const pts = [FROM, A, B].map(toMap);
  return (
    <div style={{ width: "100%", height: "100%", background: "#0a0d12" }}>
      <WorldMap viewBox={[250, 60, 360, 170]}>
        <path d={greatCirclePath(FROM, A)} fill="none" stroke="#e5675f" strokeWidth="2.2" strokeLinecap="round" />
        <path d={greatCirclePath(FROM, B)} fill="none" stroke="#4fbf8b" strokeWidth="2.2" strokeLinecap="round" />
        {pts.map(([x, y], k) => (
          <circle key={k} cx={x} cy={y} r={k === 0 ? 5 : 4} fill={k === 0 ? "#6fa8dc" : "#fff"} />
        ))}
      </WorldMap>
    </div>
  );
}
