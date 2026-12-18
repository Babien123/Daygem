import type { Tip } from "@/games/kit/FirstTimeTips";

function Mini({ holes = [], you, ai, dots = [] }: { holes?: number[]; you: number; ai: number; dots?: number[] }) {
  return (
    <svg viewBox="0 0 125 125" width="125" height="125">
      {Array.from({ length: 25 }, (_, i) => {
        const x = (i % 5) * 25;
        const y = Math.floor(i / 5) * 25;
        if (holes.includes(i)) return null;
        return (
          <g key={i}>
            <rect x={x + 1.5} y={y + 1.5} width="22" height="22" rx="5" fill="#232733" />
            {i === you && <circle cx={x + 12.5} cy={y + 12.5} r="8" fill="#f2efe6" />}
            {i === ai && <circle cx={x + 12.5} cy={y + 12.5} r="8" fill="#5b6884" />}
            {dots.includes(i) && <circle cx={x + 12.5} cy={y + 12.5} r="3.5" fill="#9aa7c7" />}
          </g>
        );
      })}
    </svg>
  );
}

export const CRUMBLE_TIPS: Tip[] = [
  { title: "Slide like a queen", body: "Your piece moves any distance in a straight line or diagonal. Glowing tiles show where you can go.", art: <Mini you={12} ai={4} dots={[10, 11, 13, 14, 2, 7, 17, 22, 0, 6, 18, 24, 8, 16, 20]} /> },
  { title: "The floor falls away", body: "The tile you leave crumbles. So does the computer's. The board shrinks every turn.", art: <Mini you={13} ai={9} holes={[12, 4, 3, 7]} /> },
  { title: "Strand the computer", body: "Whoever can't move loses. Cut the floor in two and keep the bigger half for yourself.", art: <Mini you={20} ai={4} holes={[10, 11, 12, 13, 14, 9]} /> },
];
