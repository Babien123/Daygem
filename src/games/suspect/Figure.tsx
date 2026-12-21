import type { Coat, Hat } from "./logic";

export const COAT_FILL: Record<Coat, string> = { red: "#e5675f", blue: "#5b9cf0", green: "#4fc283", yellow: "#f2c94c", white: "#ecebf3" };
const COAT_SHADE: Record<Coat, string> = { red: "#b9463f", blue: "#3b74c4", green: "#2f9862", yellow: "#c99f2a", white: "#b9b8c6" };
const SKIN = ["#f1c9a5", "#c98f62", "#8a5a3b"] as const;
const HAIR = ["#3a2a20", "#1d1a18", "#7a5230"] as const;

/** One crowd figure, drawn in a 40 × 56 box. */
export function Figure({ coat, hat, glasses, bag, skin, flip }: { coat: Coat; hat: Hat; glasses: boolean; bag: boolean; skin: number; flip?: boolean }) {
  return (
    <g transform={flip ? "translate(40 0) scale(-1 1)" : undefined}>
      <ellipse cx="20" cy="54.5" rx="11" ry="1.6" fill="#000" opacity="0.45" />
      {bag && <path d="M14 30 L29 41" stroke="#6b4e34" strokeWidth="1.4" fill="none" />}
      <path d="M9 54 L9 37 Q9 28.5 20 28.5 Q31 28.5 31 37 L31 54 Z" fill={COAT_FILL[coat]} />
      <path d="M20 29 L20 54" stroke={COAT_SHADE[coat]} strokeWidth="1.2" />
      <path d="M16 29.2 L20 33.5 L24 29.2" fill="none" stroke={COAT_SHADE[coat]} strokeWidth="1.2" />
      {bag && <rect x="27" y="40" width="9" height="9" rx="1.6" fill="#9a7048" stroke="#6b4e34" strokeWidth="1" />}
      <rect x="17.5" y="24" width="5" height="5" fill={SKIN[skin]!} />
      <circle cx="20" cy="18.5" r="7.2" fill={SKIN[skin]!} />
      {hat === "none" && <path d="M12.9 17.8 Q13 10.6 20 10.6 Q27 10.6 27.1 17.8 Q24.5 13.6 20 14.2 Q15.4 13.6 12.9 17.8 Z" fill={HAIR[skin]!} />}
      {hat === "cap" && (
        <>
          <path d="M12.6 16.2 Q12.8 9.6 20 9.6 Q27.2 9.6 27.4 16.2 Z" fill="#30303a" />
          <path d="M25 15.6 L33.5 16.4 Q33 17.8 25 17.4 Z" fill="#30303a" />
        </>
      )}
      {hat === "tophat" && (
        <>
          <rect x="14" y="1.5" width="12" height="11" rx="1" fill="#1b1b22" stroke="#4a4a58" strokeWidth="0.8" />
          <rect x="14" y="9.4" width="12" height="2" fill="#7d6ce8" />
          <rect x="10.5" y="12" width="19" height="2.6" rx="1.3" fill="#1b1b22" stroke="#4a4a58" strokeWidth="0.8" />
        </>
      )}
      {hat === "beanie" && (
        <>
          <path d="M12.4 16.4 Q12.4 8.4 20 8.4 Q27.6 8.4 27.6 16.4 Z" fill="#d6618f" />
          <rect x="12" y="14.2" width="16" height="3.4" rx="1.4" fill="#b14672" />
          <circle cx="20" cy="7.6" r="2.4" fill="#f3b2cb" />
        </>
      )}
      {glasses && (
        <g fill="rgba(160,220,255,0.25)" stroke="#111116" strokeWidth="1.3">
          <circle cx="16.8" cy="19.2" r="2.5" />
          <circle cx="23.2" cy="19.2" r="2.5" />
          <path d="M19.3 19 L20.7 19" fill="none" />
        </g>
      )}
    </g>
  );
}
