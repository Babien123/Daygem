import type { ReactNode } from "react";
import type { Coat, Hat } from "./logic";

/** Flat colours: dark phones leave them alone. Hats are never in a coat's colour, so "red coat" can't be read off a hat. */
export const COAT_FILL: Record<Coat, string> = { red: "#ff3f5f", blue: "#1f8dff", green: "#19bd7c", yellow: "#ffc629", white: "#fbf8ff" };
const COAT_SHADE: Record<Coat, string> = { red: "#c2163f", blue: "#1160d2", green: "#0b8757", yellow: "#e58c06", white: "#c4bcec" };
const SKIN = ["#ffd6b2", "#dfa273", "#a56a40"] as const;
const SKIN_SHADE = ["#f0ac80", "#bf7d4d", "#844f2b"] as const;
const HAIR = ["#b4561f", "#6d3a1a", "#4b2a18"] as const;

const COAT = "M8.2 54.4 V39 Q8.2 28.6 20 28.6 Q31.8 28.6 31.8 39 V54.4 Q31.8 55.4 30.8 55.4 H9.2 Q8.2 55.4 8.2 54.4 Z";
const CAP = "M11.9 16.6 Q11.4 8 20 8 Q28.6 8 28.1 16.6 Z";
const PEAK = "M20 15 H28 Q35.6 15 36 17.4 Q36 18.7 34.4 18.6 L20 17.6 Z";
const TOP = "M13.4 1.6 Q13.4 0 15 0 H25 Q26.6 0 26.6 1.6 L25.8 13.4 H14.2 Z";
const BRIM = "M9.2 13.6 Q9.2 12.2 10.6 12.2 H29.4 Q30.8 12.2 30.8 13.6 Q30.8 15.4 29 15.4 H11 Q9.2 15.4 9.2 13.6 Z";
const KNIT = "M11.8 15.2 Q11.4 7.2 20 7.2 Q28.6 7.2 28.2 15.2 Z";
const HAIRDO = "M12.2 20 Q9.8 9.6 18.6 9.2 Q21.4 7.6 24.6 9.6 Q30 11.4 27.8 20 Q27 15.6 23.8 14.6 Q18.6 16.4 14.4 15 Q12.8 16.6 12.2 20 Z";
const BAG = "M24.4 41.2 Q24.4 40 25.6 40 H36.4 Q37.6 40 37.6 41.2 V49 Q37.6 50.6 36 50.6 H26 Q24.4 50.6 24.4 49 Z";

/** The outline of each hat, for the white edge round a figure. */
const HAT_EDGE: Record<Hat, string> = { none: HAIRDO, cap: `${CAP} ${PEAK}`, tophat: `${TOP} ${BRIM}`, beanie: `${KNIT} M17 6 A3 3 0 1 1 23 6 A3 3 0 1 1 17 6 Z M11 13.4 H29 V18 H11 Z` };

function HatArt({ hat, hair = HAIR[0] }: { hat: Hat; hair?: string }) {
  if (hat === "none") return <path d={HAIRDO} fill={hair} />;
  if (hat === "cap")
    return (
      <>
        <path d={CAP} fill="#ff8b24" />
        <path d="M23.6 8.9 Q28.5 10.6 28.1 16.6 H23.4 Q24.6 12.4 23.6 8.9 Z" fill="#e0650a" />
        <path d={PEAK} fill="#c94f05" />
        <path d="M14.6 13.4 Q15 10.4 17.6 9.8" fill="none" stroke="#ffd9a6" strokeWidth="1.1" strokeLinecap="round" />
      </>
    );
  if (hat === "tophat")
    return (
      <>
        <path d={TOP} fill="#5b36d6" />
        <path d="M22.6 0 H25 Q26.6 0 26.6 1.6 L25.8 13.4 H22 Z" fill="#4322ab" />
        <path d="M14 8.8 H26.1 L25.9 12.2 H14.1 Z" fill="#ffc021" />
        <path d={BRIM} fill="#4a28bd" />
        <path d="M15.7 2 V7" stroke="#b7a2ff" strokeWidth="1.1" strokeLinecap="round" />
      </>
    );
  return (
    <>
      <circle cx="20" cy="6" r="3" fill="#ffc4dc" />
      <path d={KNIT} fill="#f4539d" />
      <path d="M23.6 8 Q28.6 9.6 28.2 15.2 H23.6 Q24.6 11.4 23.6 8 Z" fill="#cf2c78" />
      <rect x="11" y="13.4" width="18" height="4.6" rx="2.2" fill="#c22a70" />
      <path d="M14.6 14.4 V17 M17.9 14.4 V17 M21.2 14.4 V17 M24.5 14.4 V17" stroke="#ff8fc0" strokeWidth="1" strokeLinecap="round" />
    </>
  );
}

function CoatArt({ coat }: { coat: Coat }) {
  return (
    <>
      <path d={COAT} fill={COAT_FILL[coat]} />
      {/* Sleeves in the shade, a collar and a row of buttons. */}
      <path d="M8.2 39 Q8.2 33 12.2 30.4 L13.4 52 H8.2 Z M31.8 39 Q31.8 33 27.8 30.4 L26.6 52 H31.8 Z" fill={COAT_SHADE[coat]} opacity="0.75" />
      <path d="M20 35.4 V55.4" stroke={COAT_SHADE[coat]} strokeWidth="1.1" />
      <path d="M14.6 29.2 L20 35.8 L25.4 29.2 L22.4 28.4 H17.6 Z" fill={COAT_SHADE[coat]} />
      <circle cx="22.2" cy="40" r="1.05" fill={coat === "yellow" ? "#b4560a" : "#ffc629"} />
      <circle cx="22.2" cy="45" r="1.05" fill={coat === "yellow" ? "#b4560a" : "#ffc629"} />
      <circle cx="22.2" cy="50" r="1.05" fill={coat === "yellow" ? "#b4560a" : "#ffc629"} />
    </>
  );
}

const BagArt = () => (
  <>
    <path d={BAG} fill="#b9622a" />
    <path d="M24.4 41.2 Q24.4 40 25.6 40 H36.4 Q37.6 40 37.6 41.2 V44.4 Q31 47.6 24.4 44.4 Z" fill="#8f4417" />
    <rect x="29.4" y="44.2" width="3.2" height="3" rx="0.8" fill="#ffc629" />
  </>
);

const GlassesArt = () => (
  <>
    <path d="M12.8 18.6 L10.8 17.8 M27.2 18.6 L29.2 17.8 M18.8 19 Q20 18.2 21.2 19" fill="none" stroke="#2b1a8c" strokeWidth="1.4" />
    <circle cx="16.2" cy="19.6" r="3.1" fill="#d9f4ff" stroke="#2b1a8c" strokeWidth="1.5" />
    <circle cx="23.8" cy="19.6" r="3.1" fill="#d9f4ff" stroke="#2b1a8c" strokeWidth="1.5" />
  </>
);

export type Mood = "calm" | "caught" | "cross";

/** One figure in the crowd, drawn in a 40 × 56 box, with a thin white edge so it stands out from those behind it. */
export function Figure({ coat, hat, glasses, bag, skin, flip, mood = "calm" }: { coat: Coat; hat: Hat; glasses: boolean; bag: boolean; skin: number; flip?: boolean; mood?: Mood }) {
  const eye = "#43210f";
  return (
    <g transform={flip ? "translate(40 0) scale(-1 1)" : undefined}>
      <ellipse cx="20" cy="55" rx="15" ry="2.6" fill="#261f8c" opacity="0.5" />
      <g fill="#fff" stroke="#fff" strokeWidth="2.6" strokeLinejoin="round">
        <path d={COAT} />
        <circle cx="20" cy="19" r="7.7" />
        <path d={HAT_EDGE[hat]} />
        {bag && <path d={BAG} />}
      </g>
      <CoatArt coat={coat} />
      <circle cx="10.7" cy="52.6" r="2" fill={SKIN[skin]} />
      <circle cx="29.3" cy="52.6" r="2" fill={SKIN[skin]} />
      {bag && <path d="M12.6 31 L30.6 41" stroke="#8f4417" strokeWidth="1.8" fill="none" />}
      {bag && <BagArt />}
      <path d="M17 24 H23 V29.4 Q20 32 17 29.4 Z" fill={SKIN_SHADE[skin]} />
      <circle cx="20" cy="19" r="7.7" fill={SKIN[skin]} />
      <path d="M22.6 11.8 A7.7 7.7 0 0 1 20 26.7 Q26 23.4 22.6 11.8 Z" fill={SKIN_SHADE[skin]} opacity="0.5" />
      {glasses && <GlassesArt />}
      {mood === "caught" ? (
        <>
          {!glasses && <path d="M14 20 a2.2 2.2 0 1 0 4.4 0 a2.2 2.2 0 1 0 -4.4 0 M21.6 20 a2.2 2.2 0 1 0 4.4 0 a2.2 2.2 0 1 0 -4.4 0" fill="#fff" />}
          <circle cx="16.2" cy="19.9" r="1.1" fill={eye} />
          <circle cx="23.8" cy="19.9" r="1.1" fill={eye} />
          <ellipse cx="20" cy="24.4" rx="1.5" ry="1.7" fill="#8f2418" />
        </>
      ) : (
        <>
          <circle cx="16.2" cy="19.7" r="1.15" fill={eye} />
          <circle cx="23.8" cy="19.7" r="1.15" fill={eye} />
          <path d={mood === "cross" ? "M17.8 24.8 Q20 23 22.2 24.8" : "M17.8 23.6 Q20 25.4 22.2 23.6"} fill="none" stroke={eye} strokeWidth="1" strokeLinecap="round" />
          {mood === "cross" && !glasses && <path d="M14.4 17 L17.8 18.2 M25.6 17 L22.2 18.2" stroke={eye} strokeWidth="1.1" strokeLinecap="round" />}
        </>
      )}
      <HatArt hat={hat} hair={HAIR[skin]} />
    </g>
  );
}

/** A clue as a little picture: the coat, the hat, the glasses or the bag, struck through when the witness says "no". */
export function ClueIcon({ trait, value, className }: { trait: "coat" | "hat" | "glasses" | "bag"; value: Coat | Hat | boolean; className?: string }) {
  const no = value === false || value === "none";
  let box = "7 28 26 28";
  let art: ReactNode;
  if (trait === "coat") art = <CoatArt coat={value as Coat} />;
  else if (trait === "hat") {
    box = value === "cap" ? "10 5 28 16" : value === "beanie" ? "9.5 1 21 19" : "8 -1 24 18";
    art = <HatArt hat={no ? "tophat" : (value as Hat)} />;
  } else if (trait === "glasses") {
    box = "10 14 20 11";
    art = <GlassesArt />;
  } else {
    box = "23 38.5 16 14";
    art = <BagArt />;
  }
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <rect width="40" height="40" rx="11" fill="#fff1d6" />
      <svg x="4.5" y="4.5" width="31" height="31" viewBox={box}>
        {art}
      </svg>
      {no && <path d="M8 32 L32 8" stroke="#fff1d6" strokeWidth="8.5" />}
      {no && <path d="M7.5 32.5 L32.5 7.5" stroke="#f0244f" strokeWidth="4.6" strokeLinecap="round" />}
    </svg>
  );
}
