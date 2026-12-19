import type { Tip } from "@/games/kit/FirstTimeTips";

function Mini({ you, ai, walls = [], route = [] }: { you: [number, number]; ai: [number, number]; walls?: [number, number, "h" | "v"][]; route?: [number, number][] }) {
  const c = 24;
  return (
    <svg viewBox={`0 0 ${5 * c} ${5 * c}`} width={5 * c} height={5 * c}>
      {Array.from({ length: 25 }, (_, i) => (
        <rect key={i} x={(i % 5) * c + 2} y={Math.floor(i / 5) * c + 2} width={c - 4} height={c - 4} rx="4" fill={Math.floor(i / 5) === 0 ? "#2a2f26" : "#1e222c"} />
      ))}
      {route.map(([x, y], k) => (
        <circle key={k} cx={x * c + c / 2} cy={y * c + c / 2} r="2.5" fill="#9be3b4" opacity="0.7" />
      ))}
      {walls.map(([x, y, o], k) => (o === "h" ? <rect key={k} x={x * c + 3} y={(y + 1) * c - 3} width={2 * c - 6} height="6" rx="3" fill="#e6b450" /> : <rect key={k} x={(x + 1) * c - 3} y={y * c + 3} width="6" height={2 * c - 6} rx="3" fill="#e6b450" />))}
      <circle cx={you[0] * c + c / 2} cy={you[1] * c + c / 2} r="8" fill="#f2efe6" />
      <circle cx={ai[0] * c + c / 2} cy={ai[1] * c + c / 2} r="8" fill="#5b6884" />
    </svg>
  );
}

export const DETOUR_TIPS: Tip[] = [
  { title: "Race to the far row", body: "Step your pawn one square at a time. The first pawn to reach the opposite row wins. The green dots show your shortest route.", art: <Mini you={[2, 4]} ai={[2, 0]} route={[[2, 3], [2, 2], [2, 1]]} /> },
  { title: "Or drop a wall", body: "Instead of stepping, place a wall to lengthen the computer's route. Each wall covers two squares. You have six, so time them.", art: <Mini you={[2, 3]} ai={[2, 1]} walls={[[1, 1, "h"]]} /> },
  { title: "Never a dead end", body: "A wall can't seal anyone in. Pawns that meet jump over each other. Count both routes: whoever is shorter is winning.", art: <Mini you={[1, 2]} ai={[3, 2]} walls={[[0, 0, "h"], [2, 2, "v"]]} /> },
];
