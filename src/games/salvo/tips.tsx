import type { Tip } from "@/games/kit/FirstTimeTips";

function Sea({ hits = [], misses = [], ship = [], clear = [] }: { hits?: number[]; misses?: number[]; ship?: number[]; clear?: number[] }) {
  return (
    <svg viewBox="0 0 150 90" width="150" height="90">
      {Array.from({ length: 30 }, (_, i) => {
        const x = (i % 6) * 25;
        const y = Math.floor(i / 6) * 18;
        return (
          <g key={i}>
            <rect x={x + 1} y={y + 1} width="23" height="16" rx="3" fill={ship.includes(i) ? "#4b5672" : clear.includes(i) ? "#10141c" : "#16202c"} />
            {hits.includes(i) && <circle cx={x + 12.5} cy={y + 9} r="5" fill="#f08a5d" />}
            {misses.includes(i) && <circle cx={x + 12.5} cy={y + 9} r="3" fill="none" stroke="#6f8fb0" strokeWidth="1.5" />}
            {clear.includes(i) && <circle cx={x + 12.5} cy={y + 9} r="1.3" fill="#3a4a5c" />}
          </g>
        );
      })}
    </svg>
  );
}

export const SALVO_TIPS: Tip[] = [
  { title: "Fire into the dark", body: "Tap a square on the enemy waters. A ring is a miss, a flame is a hit. Then the computer fires back at you.", art: <Sea hits={[8]} misses={[2, 15, 27]} /> },
  { title: "Follow the hit", body: "Ships lie straight, across or down. After a hit, try the squares beside it to find which way it runs.", art: <Sea hits={[13, 14]} misses={[12]} /> },
  { title: "Read the clear water", body: "Ships never touch. When one sinks, the water around it is marked clear, so don't waste shots there. Sink all five before it sinks yours.", art: <Sea ship={[13, 14, 15]} clear={[6, 7, 8, 9, 10, 12, 16, 18, 19, 20, 21, 22]} /> },
];
