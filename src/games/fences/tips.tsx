import type { Tip } from "@/games/kit/FirstTimeTips";

function Plots({ fences, claimed, risky }: { fences: string[]; claimed?: boolean; risky?: string }) {
  return (
    <svg viewBox="0 0 150 90" width="150" height="90">
      {claimed && <rect x="22" y="22" width="46" height="46" rx="6" fill="rgba(169,155,255,0.3)" />}
      {fences.map((d) => (
        <path key={d} d={d} stroke="#a99bff" strokeWidth="5" strokeLinecap="round" />
      ))}
      {risky && <path d={risky} stroke="#e5675f" strokeWidth="5" strokeDasharray="6 5" strokeLinecap="round" />}
      {[15, 75, 135].flatMap((x) => [15, 75].map((y) => <circle key={`${x}${y}`} cx={x} cy={y} r="4.5" fill="#d8d4c8" />))}
    </svg>
  );
}

export const FENCES_TIPS: Tip[] = [
  { title: "Close the fourth side", body: "Tap between two posts to build a fence. Whoever builds the fourth side of a plot claims it and builds again straight away.", art: <Plots fences={["M15 15 H75", "M15 15 V75", "M15 75 H75", "M75 15 V75"]} claimed /> },
  { title: "Don't build the third side", body: "A fence that leaves a plot with three sides hands it to the computer. When you hover a fence like that, it turns red.", art: <Plots fences={["M75 15 H135", "M135 15 V75"]} risky="M75 75 H135" /> },
  { title: "The endgame is about chains", body: "Late on, every fence gives something away. Give away the shortest chain. Pro move: when taking a long chain, leave the last two plots so the computer has to open the next one.", art: <Plots fences={["M15 15 H135", "M15 75 H135", "M15 15 V75"]} /> },
];
