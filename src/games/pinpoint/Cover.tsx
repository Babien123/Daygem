import { mapProjection, WORLD } from "./logic";

const SHOWN = new Set([
  "Iceland", "Norway", "Sweden", "Finland", "Denmark", "United Kingdom", "Ireland", "France", "Spain", "Portugal", "Germany", "Poland",
  "Italy", "Netherlands", "Belgium", "Switzerland", "Austria", "Czechia", "Slovakia", "Hungary", "Romania", "Bulgaria", "Greece",
  "Serbia", "Croatia", "Bosnia and Herz.", "Slovenia", "Albania", "Macedonia", "Montenegro", "Kosovo", "Estonia", "Latvia",
  "Lithuania", "Belarus", "Ukraine", "Moldova", "Russia", "Turkey", "Morocco", "Algeria", "Tunisia", "Libya", "Luxembourg",
]);

/** Card art: a slice of the map with a guess, the answer and the line between them. */
export function PinpointCover() {
  const p = mapProjection();
  const guess = p([2.0, 49.5])!;
  const answer = p([12.5, 41.9])!; // Rome
  const [cx, cy] = [(guess[0] + answer[0]) / 2, (guess[1] + answer[1]) / 2];
  const w = 92;
  const h = (w * 9) / 16;
  return (
    <svg viewBox={`${cx - w / 2} ${cy - h / 2} ${w} ${h}`} aria-hidden style={{ width: "100%", height: "100%" }}>
      {WORLD.countries
        .filter((c) => SHOWN.has(c.name))
        .map((c) => (
          <path key={c.name} d={c.d} fill="#24242b" stroke="#3a3a44" strokeWidth="0.35" />
        ))}
      <line x1={guess[0]} y1={guess[1]} x2={answer[0]} y2={answer[1]} stroke="rgba(244,244,246,0.6)" strokeWidth="0.6" strokeDasharray="1.6 1.8" />
      <circle cx={guess[0]} cy={guess[1]} r="2.6" fill="rgba(244,244,246,0.15)" stroke="rgba(244,244,246,0.6)" strokeWidth="0.4" />
      <circle cx={guess[0]} cy={guess[1]} r="1.2" fill="#f4f4f6" />
      <circle cx={answer[0]} cy={answer[1]} r="4.5" fill="none" stroke="#8b7cf6" strokeWidth="0.5" opacity="0.6" />
      <circle cx={answer[0]} cy={answer[1]} r="1.8" fill="#8b7cf6" stroke="#09090b" strokeWidth="0.5" />
    </svg>
  );
}
