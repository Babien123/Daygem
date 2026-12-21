import { Figure } from "./Figure";

const CROWD = [
  { x: 18, y: 26, coat: "blue", hat: "cap", glasses: false, bag: false, skin: 0 },
  { x: 46, y: 22, coat: "red", hat: "beanie", glasses: true, bag: false, skin: 1 },
  { x: 74, y: 28, coat: "green", hat: "none", glasses: false, bag: true, skin: 2 },
  { x: 102, y: 22, coat: "red", hat: "tophat", glasses: true, bag: false, skin: 0 },
  { x: 130, y: 26, coat: "yellow", hat: "cap", glasses: false, bag: false, skin: 1 },
  { x: 32, y: 52, coat: "white", hat: "tophat", glasses: false, bag: true, skin: 2 },
  { x: 60, y: 50, coat: "red", hat: "tophat", glasses: false, bag: false, skin: 1 },
  { x: 88, y: 54, coat: "blue", hat: "beanie", glasses: true, bag: true, skin: 0 },
  { x: 116, y: 50, coat: "green", hat: "cap", glasses: true, bag: false, skin: 2 },
] as const;

/** Card art: a little crowd, one figure ringed. */
export function SuspectCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {CROWD.map((p, i) => (
        <g key={i} transform={`translate(${p.x - 2} ${p.y}) scale(0.62)`}>
          <Figure {...p} />
        </g>
      ))}
      <rect x="96" y="18" width="30" height="42" rx="7" fill="none" stroke="#5fe0a0" strokeWidth="1.6" />
    </svg>
  );
}
