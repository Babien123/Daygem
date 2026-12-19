import type { Tip } from "@/games/kit/FirstTimeTips";

const Y = "#f2efe6";
const A = "#5b6884";
function Mini({ cells, cols = 4, hi = [] as number[] }: { cells: string; cols?: number; hi?: number[] }) {
  const rows = Math.ceil(cells.length / cols);
  return (
    <svg viewBox={`0 0 ${cols * 26 + 8} ${rows * 26 + 8}`} width={cols * 26 + 8} height={rows * 26 + 8}>
      <rect x="1" y="1" width={cols * 26 + 6} height={rows * 26 + 6} rx="8" fill="#1a1d26" stroke="#3b4152" />
      {[...cells].map((ch, i) => {
        const x = 4 + (i % cols) * 26 + 13;
        const y = 4 + Math.floor(i / cols) * 26 + 13;
        return <circle key={i} cx={x} cy={y} r="10" fill={ch === "y" ? Y : ch === "a" ? A : ch === "s" ? "#454952" : "#0e1015"} stroke={hi.includes(i) ? "#9be3b4" : "none"} strokeWidth="2.5" />;
      })}
    </svg>
  );
}

export const FOURUP_TIPS: Tip[] = [
  { title: "Drop and stack", body: "Tap a column and your disc falls to the lowest free space. Four of yours in a row in any direction wins.", art: <Mini cells={"....a...ay..yyya"} hi={[12, 13, 14]} /> },
  { title: "Block the three", body: "When the computer has three in a line with a free fourth space it can reach, drop there first or it wins next move.", art: <Mini cells={"........a...aay."} /> },
  { title: "Stones are dead space", body: "Today's grey stones can't be part of anyone's line. They change which columns and diagonals matter.", art: <Mini cells={"........s...sy.a"} /> },
];
