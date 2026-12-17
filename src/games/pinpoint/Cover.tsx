import pin from "@/games/data/cover-pinpoint.json";

// Pre-projected by scripts/build-cover-geo.mjs, so the card needs neither the world map nor d3.
const { guess, answer, view, countries } = pin as { guess: number[]; answer: number[]; view: number[]; countries: string[] };

/** Card art: a slice of the map with a guess, the answer and the line between them. */
export function PinpointCover() {
  return (
    <svg viewBox={view.join(" ")} aria-hidden style={{ width: "100%", height: "100%" }}>
      {countries.map((d, i) => (
        <path key={i} d={d} fill="#24242b" stroke="#3a3a44" strokeWidth="0.35" />
      ))}
      <line x1={guess[0]} y1={guess[1]} x2={answer[0]} y2={answer[1]} stroke="rgba(244,244,246,0.6)" strokeWidth="0.6" strokeDasharray="1.6 1.8" />
      <circle cx={guess[0]} cy={guess[1]} r="2.6" fill="rgba(244,244,246,0.15)" stroke="rgba(244,244,246,0.6)" strokeWidth="0.4" />
      <circle cx={guess[0]} cy={guess[1]} r="1.2" fill="#f4f4f6" />
      <circle cx={answer[0]} cy={answer[1]} r="4.5" fill="none" stroke="#8b7cf6" strokeWidth="0.5" opacity="0.6" />
      <circle cx={answer[0]} cy={answer[1]} r="1.8" fill="#8b7cf6" stroke="#09090b" strokeWidth="0.5" />
    </svg>
  );
}
