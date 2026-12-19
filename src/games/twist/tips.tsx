import type { Tip } from "@/games/kit/FirstTimeTips";

function Corner({ cells, arrow }: { cells: string; arrow?: "cw" | "ccw" }) {
  return (
    <svg viewBox="0 0 110 110" width="110" height="110">
      <rect x="5" y="5" width="100" height="100" rx="16" fill="#1c1f29" stroke="#3b4152" />
      {[...cells].map((ch, i) => (
        <circle key={i} cx={22 + (i % 3) * 33} cy={22 + Math.floor(i / 3) * 33} r="11" fill={ch === "y" ? "#f2efe6" : ch === "a" ? "#5b6884" : "#0d0f14"} />
      ))}
      {arrow && <path d={arrow === "cw" ? "M78 2 A 50 50 0 0 1 108 32" : "M32 2 A 50 50 0 0 0 2 32"} stroke="#e6b450" strokeWidth="3" fill="none" />}
    </svg>
  );
}

export const TWIST_TIPS: Tip[] = [
  { title: "Place, then twist", body: "Tap an empty hole for your marble. Then the arrows appear: tap one to turn that corner a quarter turn.", art: <Corner cells={"y...a...."} arrow="cw" /> },
  { title: "Twists move everyone", body: "Turning a corner carries every marble in it, the computer's too. Use it to wreck its line or slide yours into place.", art: <Corner cells={"..y.a...."} /> },
  { title: "Five in a row", body: "Line up five across, down or diagonally. Lines usually cross two corners, so watch what one twist can do.", art: <Corner cells={"yyy..a.a."} /> },
];
